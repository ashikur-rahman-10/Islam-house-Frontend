import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import JsBarcode from 'jsbarcode';
import QRCode from 'qrcode';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import { createReturn, getInvoice, qrToken, settle } from '../../api/posApi';
import { Badge, DataTable, ErrorBox, Spinner, act, useDocTitle } from '../../Components/Ui';
import CustomerPicker from '../../Components/POS/CustomerPicker';
import LoadingButton from '../../Components/LoadingButton';
import { date, dateTime, money, requestId } from '../../utils/format';
import defaultLogo from '../../assets/Images/logo.png';

// Printable invoice. Barcode = invoice number; QR = public verification link (token is fetched fresh, never stored raw).
export function InvoicePrint({ data, token: initialToken, api }) {
  const { invoice: inv, company, invoiceSettings, catalog } = data;
  const [size, setSize] = useState(invoiceSettings?.defaultSize || 'A4');
  const [qr, setQr] = useState('');
  const [logoFailed, setLogoFailed] = useState(false);
  const bar = useRef(null);
  useEffect(() => {
    let live = true;
    (async () => {
      if (invoiceSettings?.enableQr === false) return;
      const token = initialToken || (await qrToken(api, inv._id).catch(() => null));
      if (token && live) setQr(await QRCode.toDataURL(`${window.location.origin}/verify/${token}`, { margin: 1, width: 120 }));
    })();
    return () => { live = false; };
  }, [inv._id, initialToken, api, invoiceSettings?.enableQr]);
  useEffect(() => { if (bar.current && invoiceSettings?.enableBarcode !== false) { try { JsBarcode(bar.current, inv.invoiceNumber, { height: 36, displayValue: true, fontSize: 12 }); } catch { /* ignore */ } } }, [inv.invoiceNumber, invoiceSettings?.enableBarcode]);
  const pageStyle = `@page { size: ${size}; margin: 0 }`;
  return (
    <div>
      <style>{pageStyle}</style>
      <div className="no-print flex gap-2 mb-3 items-center">
        <select className="select select-bordered select-sm" value={size} onChange={(e) => setSize(e.target.value)}><option>A4</option><option>A5</option></select>
        <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Print</button>
      </div>
      <div className={`invoice-sheet ${size} shadow`}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <div><img src={logoFailed || !company?.logoUrl ? defaultLogo : company.logoUrl} onError={() => setLogoFailed(true)} alt={company?.name || 'Islam House Publications'} style={{ height: size === 'A5' ? 54 : 76, width: 'auto', display: 'block' }} /><div style={{ marginTop: 4 }}>{company?.address}</div><div>{company?.phone}</div></div>
          <div style={{ textAlign: 'right' }}><div style={{ fontWeight: 700 }}>INVOICE</div><div>{inv.invoiceNumber}</div><div>{date(inv.finalizedAt)}</div><svg ref={bar} /></div>
        </div>
        <div style={{ margin: '8px 0' }}>Customer: {inv.customerSnapshot?.name || 'Walk-in customer'} {inv.customerSnapshot?.phone}{inv.customerSnapshot?.address ? ` — ${inv.customerSnapshot.address}` : ''}</div>
        <table><thead><tr><th>#</th><th>{catalog?.itemName || 'Item'}</th><th className="num">Price</th><th className="num">Qty</th><th className="num">Disc.</th><th className="num">Total</th></tr></thead>
          <tbody>{inv.items.map((i, n) => <tr key={n}><td>{n + 1}</td><td>{i.titleSnapshot}</td><td className="num">{money(i.unitPrice)}</td><td className="num">{i.quantity}</td><td className="num">{money(i.discountAmount)}</td><td className="num">{money(i.lineTotal)}</td></tr>)}</tbody></table>
        <div style={{ marginLeft: 'auto', width: '55%', marginTop: 8 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{money(inv.subtotal)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Discount</span><span>-{money(inv.discountTotal)}</span></div>
          {inv.shippingFee > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Shipping</span><span>{money(inv.shippingFee)}</span></div>}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Total</span><span>{money(inv.grandTotal)}</span></div>
          {inv.returnedAmount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Returned</span><span>-{money(inv.returnedAmount)}</span></div>}
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Paid</span><span>{money(inv.paidAmount - inv.refundedAmount)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>Due</span><span>{money(inv.dueAmount)}</span></div>
        </div>
        <div style={{ marginTop: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ fontSize: '0.9em' }}>Thank you for your purchase.</div>{qr && <img src={qr} alt="Verify invoice" width="90" height="90" />}
        </div>
      </div>
    </div>
  );
}

export default function InvoiceView() {
  const { number } = useParams();
  useDocTitle(`Invoice ${number}`);
  const api = useAxiosSecure();
  const { can } = usePermissions();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['invoice', number], queryFn: () => getInvoice(api, number) });
  const [amount, setAmount] = useState(''); const [method, setMethod] = useState('cash'); const [ref, setRef] = useState('');
  const [rets, setRets] = useState({}); const [refundMethod, setRefundMethod] = useState('cash');
  const [assign, setAssign] = useState(false); const [pick, setPick] = useState({ customer: null }); const [assignReason, setAssignReason] = useState(''); const [assigning, setAssigning] = useState(false);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;
  const inv = data.invoice;
  const reload = () => qc.invalidateQueries({ queryKey: ['invoice', number] });

  const collect = async () => {
    if (await act(() => settle(api, inv._id, { requestId: requestId(), method, amount: Number(amount), ...(ref && { transactionReference: ref }) }), 'Payment recorded')) { setAmount(''); setRef(''); reload(); }
  };
  const doReturn = async () => {
    const items = Object.entries(rets).filter(([, v]) => v.qty > 0).map(([bookId, v]) => ({ bookId, quantity: Number(v.qty), condition: v.condition || 'sellable' }));
    if (!items.length) return;
    const reason = window.prompt('Reason for return?'); if (!reason || reason.trim().length < 3) return;
    if (await act(() => createReturn(api, { requestId: requestId(), invoiceId: inv._id, reason, items, refund: { method: refundMethod } }), 'Return recorded')) { setRets({}); reload(); }
  };

  return (
    <div className="p-4 space-y-4">
      <div className="no-print flex flex-wrap items-center gap-2"><Link to="/admin/invoices" className="btn btn-sm">← Selling Invoice</Link>
        <Badge status={inv.paymentStatus} /> <span>Due {money(inv.dueAmount)}</span></div>

      {inv.dueAmount > 0 && can('payments.collect', 'payments.collectOwn') && (
        <div className="no-print bg-base-100 p-3 rounded-box flex flex-wrap gap-2 items-end">
          <select className="select select-bordered select-sm" value={method} onChange={(e) => setMethod(e.target.value)}>{['cash', 'bank', 'bkash', 'rocket', 'nagad'].map((m) => <option key={m}>{m}</option>)}</select>
          <input type="number" min="0" className="input input-bordered input-sm w-32" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <button className="btn btn-xs" onClick={() => setAmount(String(inv.dueAmount))}>Full</button>
          {method !== 'cash' && <input className="input input-bordered input-sm" placeholder="Transaction ref" value={ref} onChange={(e) => setRef(e.target.value)} />}
          <button className="btn btn-primary btn-sm" disabled={!(Number(amount) > 0)} onClick={collect}>Collect</button>
        </div>
      )}

      {!inv.customerId && can('payments.collect') && (
        <div className="no-print bg-base-100 p-3 rounded-box space-y-2">
          <div className="flex items-center gap-2 flex-wrap"><b>Walk-in invoice</b><button className="btn btn-sm" onClick={() => setAssign(!assign)}>{assign ? 'Close' : 'Assign a customer'}</button></div>
          {assign && (<>
            <CustomerPicker value={pick} onChange={setPick} allowWalkIn={false} />
            <input className="input input-bordered input-sm w-full" placeholder="Reason (required, audited)" value={assignReason} onChange={(e) => setAssignReason(e.target.value)} />
            <LoadingButton className="btn btn-primary btn-sm" loading={assigning} loadingText="Saving…" disabled={!pick.customer || assignReason.trim().length < 3}
              onClick={async () => { setAssigning(true); const ok = await act(() => api.patch(`/invoices/${inv._id}/customer`, { customerId: pick.customer._id, ...(pick.addressIndex !== undefined && { addressIndex: pick.addressIndex }), reason: assignReason.trim() }).then((r) => r.data), 'Customer assigned'); setAssigning(false); if (ok) { setAssign(false); reload(); } }}>Assign to this invoice</LoadingButton>
          </>)}
        </div>
      )}

      <div className="overflow-x-auto"><InvoicePrint data={data} api={api} /></div>

      <div className="no-print"><h3 className="font-bold mb-1">Payments</h3>
        <DataTable rows={data.payments} columns={[
          { key: 'paymentNumber', label: 'No.' }, { key: 'receivedAt', label: 'Date', render: (p) => dateTime(p.receivedAt) },
          { key: 'paymentType', label: 'Type' }, { key: 'method', label: 'Method' }, { key: 'amount', label: 'Amount', render: (p) => money(p.amount) },
          { key: 'verificationStatus', label: 'Status', render: (p) => <Badge status={p.verificationStatus} /> }, { key: 'transactionReference', label: 'Ref' },
        ]} /></div>

      {can('payments.collect') && inv.status === 'finalized' && (
        <div className="no-print bg-base-100 p-3 rounded-box space-y-2"><h3 className="font-bold">Customer return</h3>
          {inv.items.map((i) => (<div key={i.bookId} className="flex gap-2 items-center text-sm"><span className="flex-1">{i.titleSnapshot} (sold {i.quantity})</span>
            <input type="number" min="0" max={i.quantity} className="input input-bordered input-xs w-16" value={rets[i.bookId]?.qty || ''} onChange={(e) => setRets({ ...rets, [i.bookId]: { ...rets[i.bookId], qty: e.target.value } })} />
            <select className="select select-bordered select-xs" aria-label="Condition" value={rets[i.bookId]?.condition || 'sellable'} onChange={(e) => setRets({ ...rets, [i.bookId]: { ...rets[i.bookId], condition: e.target.value } })}><option value="sellable">sellable (restock)</option><option value="damaged">damaged (hold)</option></select></div>))}
          <div className="flex gap-2 items-center text-sm">Refund method (used only if the customer has paid more than the new total):
            <select className="select select-bordered select-xs" value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)}>{['cash', 'bank', 'bkash', 'rocket', 'nagad'].map((m) => <option key={m}>{m}</option>)}</select></div>
          <button className="btn btn-sm btn-warning" onClick={doReturn}>Record return</button></div>
      )}
    </div>
  );
}
