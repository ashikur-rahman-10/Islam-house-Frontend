import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import useOrderActions, { NEXT, NEXT_LABEL } from '../../Hooks/useOrderActions';
import { adminOrder } from '../../api/ordersApi';
import { Badge, ErrorBox, Page, Spinner, useDocTitle } from '../../Components/Ui';
import { dateTime, money } from '../../utils/format';
import OrderTracker from '../../Components/OrderTracker';
import useSite from '../../Hooks/useSite';

// One online order on its own page: what was ordered (item, quantity, price), who gets it, where, how it is paid, and what to do next.
export default function OrderView() {
  const { id } = useParams();
  const api = useAxiosSecure(); const qc = useQueryClient(); const nav = useNavigate();
  const { L } = useSite();
  const { data: o, isLoading, error, refetch } = useQuery({ queryKey: ['admin-order', id], queryFn: () => adminOrder(api, id) });
  useDocTitle(o ? `Order ${o.orderNumber}` : 'Order');
  const reload = () => { qc.invalidateQueries({ queryKey: ['admin-order'] }); qc.invalidateQueries({ queryKey: ['admin-orders'] }); qc.invalidateQueries({ queryKey: ['orders-new'] }); };
  const { advance, cancel } = useOrderActions(reload);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;
  return (
    <Page title={`Order ${o.orderNumber}`} actions={<>
      <Link to="/admin/orders" className="btn btn-sm">← All orders</Link>
      {NEXT[o.orderStatus] && <button className="btn btn-sm btn-primary" onClick={() => advance(o)}>{NEXT_LABEL[o.orderStatus]}</button>}
      {['placed', 'confirmed', 'processing'].includes(o.orderStatus) && <button className="btn btn-sm btn-error btn-outline" onClick={() => cancel(o)}>Cancel order</button>}
      {o.invoiceNumber && <Link className="btn btn-sm" to={`/admin/invoices/${o.invoiceNumber}`}>Invoice</Link>}
    </>}>
      <div className="bg-base-100 rounded-box p-4 grid gap-4 max-w-4xl">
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
      </div>
    </Page>
  );
}
