import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { purchases, suppliers } from '../../api/inventoryApi';
import { searchBooks } from '../../api/posApi';
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, act, askReason, confirm, useDocTitle } from '../../Components/Ui';
import { date, money, requestId } from '../../utils/format';
import useSite from '../../Hooks/useSite';

function SupplierForm({ api, onDone }) {
  const [f, setF] = useState({ name: '', phone: '', openingBalance: '' });
  const save = async () => { if (await act(() => api.post('/suppliers', { name: f.name, phone: f.phone, openingBalance: Number(f.openingBalance) || 0 }).then((r) => r.data), 'Supplier added')) { setF({ name: '', phone: '', openingBalance: '' }); onDone(); } };
  return (<div className="flex gap-2 flex-wrap bg-base-100 p-3 rounded-box items-end">
    <input className="input input-bordered input-sm" placeholder="Supplier name" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
    <input className="input input-bordered input-sm" placeholder="Phone" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
    <input type="number" className="input input-bordered input-sm w-36" placeholder="Opening balance owed" value={f.openingBalance} onChange={(e) => setF({ ...f, openingBalance: e.target.value })} />
    <button className="btn btn-sm" disabled={!f.name.trim()} onClick={save}>Add supplier</button></div>);
}

function PurchaseForm({ api, suppliersList, onDone }) {
  const { L, catalog } = useSite();
  const [supplierId, setSupplierId] = useState(''); const [items, setItems] = useState([]); const [extra, setExtra] = useState('');
  const [pay, setPay] = useState({ amount: '', method: 'cash', reference: '' });
  const [receiveNow, setReceiveNow] = useState(true); // stock goes in at once as a new batch; untick to record an order that has not arrived yet
  const [q, setQ] = useState(''); const [res, setRes] = useState([]); const [rid] = useState(requestId());
  const find = async (v) => { setQ(v); if (v.length < 2) return setRes([]); try { setRes((await searchBooks(api, v)).items); } catch { setRes([]); } };
  const sub = items.reduce((s, i) => s + i.quantity * i.unitCost, 0); const total = sub + (Number(extra) || 0);
  const save = async () => {
    const body = { requestId: rid, supplierId, receiveNow, additionalCost: Number(extra) || 0, items: items.map((i) => ({ bookId: i._id, quantity: Number(i.quantity), unitCost: Number(i.unitCost), ...(i.expiryDate && { expiryDate: i.expiryDate }) })),
      ...(Number(pay.amount) > 0 && { payment: { amount: Number(pay.amount), method: pay.method, ...(pay.reference && { reference: pay.reference }) } }) };
    if (await act(() => api.post('/purchases', body).then((r) => r.data), receiveNow ? 'Purchase saved and stock added' : 'Purchase saved (stock is added when you receive it)')) onDone();
  };
  return (
    <div className="bg-base-100 p-3 rounded-box space-y-2">
      <select className="select select-bordered select-sm" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Select supplier</option>{suppliersList.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}</select>
      <div className="relative"><input className="input input-bordered input-sm w-full" placeholder={`Add ${L.itemLower} (search)`} value={q} onChange={(e) => find(e.target.value)} />
        {res.length > 0 && <ul className="menu bg-base-100 shadow rounded-box absolute z-10 w-full">{res.map((b) => <li key={b._id}><button onClick={() => { if (!items.find((i) => i._id === b._id)) setItems([...items, { _id: b._id, title: b.title, quantity: 1, unitCost: b.purchaseCost || '' }]); setQ(''); setRes([]); }}>{b.title} <span className="opacity-60">{b.sku}</span></button></li>)}</ul>}</div>
      {items.map((i) => (<div key={i._id} className="flex gap-2 items-center text-sm"><span className="flex-1">{i.title}</span>
        <input type="number" min="1" className="input input-bordered input-xs w-20" value={i.quantity} onChange={(e) => setItems(items.map((x) => (x._id === i._id ? { ...x, quantity: e.target.value } : x)))} />
        <input type="number" min="0" step="0.01" className="input input-bordered input-xs w-24" placeholder="Unit cost" value={i.unitCost} onChange={(e) => setItems(items.map((x) => (x._id === i._id ? { ...x, unitCost: e.target.value } : x)))} />
        {catalog.trackExpiry && <input type="date" className="input input-bordered input-xs w-36" aria-label="Expiry date" title="Expiry date (required)" value={i.expiryDate || ''} onChange={(e) => setItems(items.map((x) => (x._id === i._id ? { ...x, expiryDate: e.target.value } : x)))} />}
        <button className="btn btn-ghost btn-xs" onClick={() => setItems(items.filter((x) => x._id !== i._id))}>✕</button></div>))}
      <div className="flex flex-wrap gap-2 items-center"><input type="number" min="0" className="input input-bordered input-xs w-32" placeholder="Freight / extra cost" value={extra} onChange={(e) => setExtra(e.target.value)} /><b>Total {money(total)}</b></div>
      <div className="flex flex-wrap gap-2 items-center text-sm">Pay now (optional):
        <input type="number" min="0" className="input input-bordered input-xs w-28" value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} />
        <select className="select select-bordered select-xs" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{['cash', 'bank', 'bkash', 'rocket', 'nagad'].map((m) => <option key={m}>{m}</option>)}</select>
        {pay.method !== 'cash' && <input className="input input-bordered input-xs" placeholder="Reference" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} />}</div>
      <label className="label cursor-pointer justify-start gap-2"><input type="checkbox" className="checkbox checkbox-sm" checked={receiveNow} onChange={(e) => setReceiveNow(e.target.checked)} /><span className="text-sm">Add the stock now (the goods have arrived). It goes in as a new batch with its own cost, so you do not need to add it again in Inventory.</span></label>
      <div className="flex gap-2"><button className="btn btn-primary btn-sm" disabled={!supplierId || !items.length || items.some((i) => !(Number(i.quantity) > 0) || !(Number(i.unitCost) > 0) || (catalog.trackExpiry && !i.expiryDate))} onClick={save}>Create purchase</button><button className="btn btn-sm" onClick={onDone}>Cancel</button></div>
    </div>
  );
}

export default function Purchases() {
  useDocTitle('Purchases');
  const api = useAxiosSecure(); const qc = useQueryClient();
  const [page, setPage] = useState(1); const [form, setForm] = useState(false);
  const sup = useQuery({ queryKey: ['suppliers'], queryFn: () => suppliers(api) });
  const pur = useQuery({ queryKey: ['purchases', page], queryFn: () => purchases(api, { page }) });
  const reload = () => { qc.invalidateQueries({ queryKey: ['purchases'] }); qc.invalidateQueries({ queryKey: ['suppliers'] }); qc.invalidateQueries({ queryKey: ['stock'] }); };
  const receive = async (p) => { if (await confirm(`Receive ${p.purchaseNumber}?`, 'Stock is added as a new batch with its own cost. This can only be done once.') && await act(() => api.post(`/purchases/${p._id}/receive`).then((r) => r.data), 'Stock received')) reload(); };
  const cancel = async (p) => { const reason = await askReason('Cancel this purchase?'); if (reason && await act(() => api.post(`/purchases/${p._id}/cancel`, { reason }).then((r) => r.data), 'Cancelled')) reload(); };
  const paySup = async (p) => {
    const v = window.prompt(`Pay supplier for ${p.purchaseNumber}. Amount (due ${p.dueAmount}):`); if (!v) return;
    if (await act(() => api.post('/purchases/supplier-payments', { supplierId: p.supplierId, purchaseId: p._id, amount: Number(v), method: 'cash' }).then((r) => r.data), 'Supplier payment recorded (cash)')) reload();
  };
  return (
    <Page title="Purchases & suppliers" actions={<button className="btn btn-primary btn-sm" onClick={() => setForm(true)}>+ New purchase</button>}>
      <SupplierForm api={api} onDone={reload} />
      {form && sup.data && <PurchaseForm api={api} suppliersList={sup.data} onDone={() => { setForm(false); reload(); }} />}
      <h2 className="font-bold">Suppliers</h2>
      {sup.isLoading ? <Spinner /> : sup.error ? <ErrorBox error={sup.error} retry={sup.refetch} /> : <DataTable rows={sup.data} columns={[{ key: 'name', label: 'Supplier' }, { key: 'phone', label: 'Phone' }, { key: 'purchased', label: 'Received purchases', render: (s) => money(s.purchased) }, { key: 'paid', label: 'Paid', render: (s) => money(s.paid) }, { key: 'outstanding', label: 'We owe', render: (s) => (s.advance > 0 ? <b className="text-success">{money(s.advance)} paid in advance</b> : <b>{money(s.outstanding)}</b>) }]} />}
      <h2 className="font-bold">Purchases</h2>
      {pur.isLoading ? <Spinner /> : pur.error ? <ErrorBox error={pur.error} retry={pur.refetch} /> : (<>
        <DataTable rows={pur.data.items} columns={[
          { key: 'purchaseNumber', label: 'No.' }, { key: 'createdAt', label: 'Date', render: (p) => date(p.createdAt) }, { key: 'supplier', label: 'Supplier', render: (p) => p.supplier?.name },
          { key: 'totalCost', label: 'Total', render: (p) => money(p.totalCost) }, { key: 'paidAmount', label: 'Paid', render: (p) => money(p.paidAmount) }, { key: 'dueAmount', label: 'Due', render: (p) => money(p.dueAmount) },
          { key: 'status', label: 'Status', render: (p) => <Badge status={p.status} /> },
          { key: 'act', label: '', render: (p) => (<div className="flex gap-1">
            {p.status === 'ordered' && <button className="btn btn-xs btn-primary" onClick={() => receive(p)}>Receive</button>}
            {p.status === 'ordered' && p.paidAmount === 0 && <button className="btn btn-xs" onClick={() => cancel(p)}>Cancel</button>}
            {p.status !== 'cancelled' && p.dueAmount > 0 && <button className="btn btn-xs" onClick={() => paySup(p)}>Pay</button>}</div>) },
        ]} /><Pager data={pur.data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
