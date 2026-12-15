import { useParams } from 'react-router-dom';
import OrderTracker from '../../Components/OrderTracker';
import PaymentAccounts from '../../Components/PaymentAccounts';
import { fetchPublicSettings } from '../../api/booksApi';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import useSite from '../../Hooks/useSite';
import { cancelMyOrder, myOrder, submitOrderPayment } from '../../api/ordersApi';
import { Badge, DataTable, ErrorBox, Field, Spinner, act, confirm, useDocTitle } from '../../Components/Ui';
import { dateTime, money } from '../../utils/format';

const STEPS = ['placed', 'confirmed', 'processing', 'shipped', 'delivered'];

export default function MyOrder() {
  const { id } = useParams();
  useDocTitle('Order');
  const api = useAxiosSecure();
  const qc = useQueryClient();
  const { L } = useSite();
  const { data: o, isLoading, error, refetch } = useQuery({ queryKey: ['my-order', id], queryFn: () => myOrder(api, id) });
  const inv = useQuery({ queryKey: ['my-order-invoice', id], queryFn: () => api.get(`/orders/my/${id}/invoice`).then((r) => r.data), enabled: !!o?.invoiceId, retry: false });
  const pub = useQuery({ queryKey: ['public-settings'], queryFn: fetchPublicSettings, staleTime: 300000 });
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { method: 'bkash' } });
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;

  const reload = () => { qc.invalidateQueries({ queryKey: ['my-order', id] }); qc.invalidateQueries({ queryKey: ['my-orders'] }); };
  const cancel = async () => {
    if (!(await confirm('Cancel this order?', 'Reserved items will be released.', 'Yes, cancel'))) return;
    if (await act(() => cancelMyOrder(api, id, 'Cancelled by customer'), 'Order cancelled')) reload();
  };
  const pay = async (v) => { if (await act(() => submitOrderPayment(api, id, { method: v.method, amount: Number(v.amount), transactionReference: v.transactionReference }), 'Payment submitted for verification')) { reset(); reload(); } };
  const cancelled = o.orderStatus === 'cancelled';
  const idx = STEPS.indexOf(o.orderStatus);
  const manual = o.paymentMethod !== 'cod' && !['paid'].includes(o.paymentStatus) && !cancelled && o.orderStatus !== 'delivered';

  return (
    <div className="space-y-4">
      <div className="bg-base-100 p-4 rounded-box space-y-3">
        <div className="flex justify-between flex-wrap gap-2"><h1 className="text-xl font-bold">Order {o.orderNumber}</h1><div className="flex gap-2"><Badge status={o.orderStatus} /><Badge status={o.paymentStatus} /></div></div>
        {cancelled ? <div className="alert alert-error">This order was cancelled.</div> : (
          <OrderTracker status={o.orderStatus} history={o.statusHistory} />)}
        <DataTable rows={o.items} columns={[
          { key: 'titleSnapshot', label: L.item }, { key: 'quantity', label: 'Qty' },
          { key: 'unitPrice', label: 'Price', render: (r) => money(r.unitPrice) }, { key: 'lineTotal', label: 'Total', render: (r) => money(r.lineTotal) },
        ]} />
        <div className="text-right space-y-1"><div>Subtotal {money(o.subtotal)}</div><div>Shipping {money(o.shippingFee)}</div><div className="font-bold">Total {money(o.grandTotal)}</div><div className="text-sm">Paid (verified) {money(o.paidAmount || 0)}</div></div>
        <div className="text-sm opacity-80">Deliver to: {o.deliveryAddress?.name}, {o.deliveryAddress?.phone}, {o.deliveryAddress?.address}, {o.deliveryAddress?.area}</div>
        <div className="text-sm"><b>History:</b> {o.statusHistory?.map((h) => `${h.status} (${dateTime(h.at)})`).join(' → ')}</div>
        {['placed', 'confirmed'].includes(o.orderStatus) && <button className="btn btn-error btn-sm" onClick={cancel}>Cancel order</button>}
      </div>

      {manual && (
        <form onSubmit={handleSubmit(pay)} className="bg-base-100 p-4 rounded-box space-y-2">
          <h2 className="font-bold">I have sent a payment</h2>
          {o.paymentAccount && (
            <p className="text-sm">You chose to pay to <b>{o.paymentAccount.label}</b>: <span className="font-mono">{o.paymentAccount.accountNumber}</span></p>
          )}
          {pub.data?.paymentAccounts?.length > 0 && o.paymentMethod !== 'cod' && (
            <PaymentAccounts accounts={pub.data.paymentAccounts} method={o.paymentMethod} selectedId={o.paymentAccount?.id} />
          )}
          <p className="text-sm opacity-70">Staff will verify it with the transaction ID before it is counted.</p>
          <div className="grid sm:grid-cols-3 gap-2">
            <select className="select select-bordered" {...register('method')}><option value="bkash">bKash</option><option value="rocket">Rocket</option><option value="nagad">Nagad</option><option value="bank">Bank</option></select>
            <Field label="Amount" error={errors.amount?.message}><input type="number" step="0.01" className="input input-bordered w-full" {...register('amount', { required: 'Required', min: { value: 1, message: 'Must be positive' } })} /></Field>
            <Field label="Transaction ID" error={errors.transactionReference?.message}><input className="input input-bordered w-full" {...register('transactionReference', { required: 'Required', minLength: { value: 3, message: 'Too short' } })} /></Field>
          </div>
          <button className="btn btn-primary btn-sm" disabled={isSubmitting}>Submit</button>
        </form>
      )}

      {inv.data && (
        <div className="bg-base-100 p-4 rounded-box"><h2 className="font-bold mb-1">Invoice {inv.data.invoiceNumber}</h2>
          <div className="text-sm">Total {money(inv.data.grandTotal)} · Paid {money(inv.data.paidAmount)} · Due {money(inv.data.dueAmount)}</div></div>
      )}
    </div>
  );
}
