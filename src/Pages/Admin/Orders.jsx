import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { adminOrders, setOrderStatus } from '../../api/ordersApi';
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, act, confirm, useDocTitle } from '../../Components/Ui';
import { date, dateTime, money } from '../../utils/format';
import OrderTracker from '../../Components/OrderTracker';
import useSite from '../../Hooks/useSite';

// Everything about one online order: what was ordered (item, quantity, price), who gets it, where, how it is paid.
function OrderDetails({ order: o, onClose, L }) {
  return (
    <dialog open className="modal modal-open" aria-label={`Order ${o.orderNumber}`}>
      <div className="modal-box w-full max-w-3xl max-h-[92vh] overflow-y-auto grid gap-4">
        <div className="flex justify-between items-start gap-2 flex-wrap">
          <div><h3 className="font-bold text-lg">Order {o.orderNumber}</h3><div className="text-sm opacity-70">{dateTime(o.createdAt)}</div></div>
          <div className="flex gap-2"><Badge status={o.orderStatus} /><Badge status={o.paymentStatus} /></div>
        </div>
        {o.orderStatus === 'cancelled' ? <div className="alert alert-error text-sm">This order was cancelled.</div> : <OrderTracker status={o.orderStatus} history={o.statusHistory} />}

        <div>
          <div className="font-semibold mb-1">Ordered {L.items} ({o.items?.length || 0})</div>
          <div className="overflow-x-auto">
            <table className="table table-sm">
              <thead><tr><th>{L.item}</th><th className="text-right">Qty</th><th className="text-right">Price</th><th className="text-right">Total</th></tr></thead>
              <tbody>
                {o.items?.map((i, n) => (
                  <tr key={n}><td>{i.titleSnapshot}{i.skuSnapshot ? <div className="text-xs opacity-60">{i.skuSnapshot}</div> : null}</td><td className="text-right font-semibold">{i.quantity}</td><td className="text-right">{money(i.unitPrice)}</td><td className="text-right">{money(i.lineTotal)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-right text-sm grid gap-0.5 mt-2">
            <div>Subtotal {money(o.subtotal)}</div>
            {o.discountTotal > 0 && <div>Discount −{money(o.discountTotal)}</div>}
            <div>Shipping {money(o.shippingFee)}</div>
            <div className="text-base font-bold">Total {money(o.grandTotal)}</div>
            <div className="text-success">Paid (verified) {money(o.paidAmount || 0)}</div>
            {o.orderStatus !== 'cancelled' && Math.round((o.grandTotal - (o.paidAmount || 0)) * 100) > 0 && <div className="text-error font-semibold">{o.paymentMethod === 'cod' ? 'To collect on delivery' : 'Due'} {money(o.grandTotal - (o.paidAmount || 0))}</div>}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <div className="bg-base-200 rounded-box p-3">
            <div className="font-semibold mb-1">Deliver to</div>
            <div>{o.deliveryAddress?.name}</div><div>{o.deliveryAddress?.phone}</div>
            <div>{o.deliveryAddress?.address}</div><div>{o.deliveryAddress?.area}</div>
            {o.note && <div className="mt-2"><b>Customer note:</b> {o.note}</div>}
          </div>
          <div className="bg-base-200 rounded-box p-3">
            <div className="font-semibold mb-1">Payment</div>
            <div className="uppercase">{o.paymentMethod === 'cod' ? 'Cash on delivery' : o.paymentMethod}</div>
            {o.paymentAccount && <div>To: {o.paymentAccount.label} <span className="font-mono">{o.paymentAccount.accountNumber}</span></div>}
            {o.paymentMethod !== 'cod' && <div className="text-xs opacity-70 mt-1">Verify the customer's transaction ID in Accounting → Payments.</div>}
            <div className="mt-2">Customer: {o.customer?.name} {o.customer?.phone}</div>
            {o.invoiceNumber && <div>Invoice: <Link className="link link-primary" to={`/admin/invoices/${o.invoiceNumber}`}>{o.invoiceNumber}</Link></div>}
          </div>
        </div>
        <details className="text-sm"><summary className="cursor-pointer font-medium">History</summary>
          <ul className="mt-1 grid gap-0.5">{o.statusHistory?.map((h, n) => <li key={n}>{dateTime(h.at)} · {h.status}</li>)}</ul>
        </details>
        <div className="modal-action"><button type="button" className="btn" onClick={onClose}>Close</button></div>
      </div>
      <form method="dialog" className="modal-backdrop"><button type="button" onClick={onClose} aria-label="Close" /></form>
    </dialog>
  );
}

const NEXT = { placed: 'confirmed', confirmed: 'processing', processing: 'shipped', shipped: 'delivered' };

export default function AdminOrders() {
  useDocTitle('Online orders');
  const api = useAxiosSecure(); const qc = useQueryClient();
  const { L } = useSite();
  const [open, setOpen] = useState(null);
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-orders', status, page], queryFn: () => adminOrders(api, { status, page }) });
  const reload = () => qc.invalidateQueries({ queryKey: ['admin-orders'] });

  const advance = async (o) => {
    const next = NEXT[o.orderStatus];
    const text = next === 'shipped' ? 'Shipping creates the invoice and removes the items from stock.' : next === 'delivered' && o.paymentMethod === 'cod' ? 'Confirm only after receiving the cash.' : '';
    if (!(await confirm(`Mark ${o.orderNumber} as ${next}?`, text))) return;
    const body = { status: next, ...(next === 'delivered' && o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? { collect: { method: 'cash' } } : {}) };
    if (await act(() => setOrderStatus(api, o._id, body), `Order ${next}`)) reload();
  };
  const cancel = async (o) => { if (await confirm(`Cancel ${o.orderNumber}?`, 'Reserved stock will be released.', 'Cancel order') && await act(() => setOrderStatus(api, o._id, { status: 'cancelled' }), 'Cancelled')) reload(); };

  return (
    <Page title="Online orders" actions={<select className="select select-bordered select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option>{['placed', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'returned'].map((s) => <option key={s}>{s}</option>)}</select>}>
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <DataTable rows={data.items} columns={[
          { key: 'orderNumber', label: 'Order' }, { key: 'createdAt', label: 'Date', render: (o) => date(o.createdAt) },
          { key: 'customer', label: 'Customer', render: (o) => `${o.customer?.name || ''} ${o.customer?.phone || ''}` },
          { key: 'items', label: L.items, render: (o) => (<button type="button" className="text-left max-w-xs line-clamp-2 hover:underline" onClick={() => setOpen(o)}>{o.items?.map((i) => `${i.titleSnapshot} ×${i.quantity}`).join(', ')}</button>) },
          { key: 'grandTotal', label: 'Total', render: (o) => money(o.grandTotal) }, { key: 'paymentMethod', label: 'Pay' },
          { key: 'paymentStatus', label: 'Payment', render: (o) => <Badge status={o.paymentStatus} /> }, { key: 'orderStatus', label: 'Status', render: (o) => <Badge status={o.orderStatus} /> },
          { key: 'act', label: '', render: (o) => (<div className="flex gap-1 flex-wrap">
            <button className="btn btn-xs min-h-8" onClick={() => setOpen(o)}>Details</button>
            {NEXT[o.orderStatus] && <button className="btn btn-xs btn-primary" onClick={() => advance(o)}>→ {NEXT[o.orderStatus]}</button>}
            {['placed', 'confirmed', 'processing'].includes(o.orderStatus) && <button className="btn btn-xs btn-error btn-outline" onClick={() => cancel(o)}>Cancel</button>}
            {o.invoiceNumber && <Link className="btn btn-xs" to={`/admin/invoices/${o.invoiceNumber}`}>Invoice</Link>}</div>) },
        ]} /><Pager data={data} page={page} setPage={setPage} /></>)}
      {open && <OrderDetails order={open} onClose={() => setOpen(null)} L={L} />}
    </Page>
  );
}
