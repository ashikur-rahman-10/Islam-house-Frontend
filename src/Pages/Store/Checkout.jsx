import { useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import useAuth from '../../Hooks/useAuth';
import usePermissions from '../../Hooks/usePermissions';
import StaffNoShop from '../../Components/StaffNoShop';
import useFreshPrices from '../../features/cart/useFreshPrices';
import { useCart } from '../../features/cart/CartProvider';
import { fetchPublicSettings } from '../../api/booksApi';
import { placeOrder } from '../../api/ordersApi';
import { Field, act, useDocTitle } from '../../Components/Ui';
import { money, requestId } from '../../utils/format';
import PaymentAccounts, { methodName } from '../../Components/PaymentAccounts';

export default function Checkout() {
  useDocTitle('Checkout');
  const api = useAxiosSecure();
  const { user } = useAuth();
  const cart = useCart();
  const { isStaff } = usePermissions();
  useFreshPrices();
  const nav = useNavigate();
  const rid = useRef(requestId()); // same id on retry => the server never creates two orders
  const settings = useQuery({ queryKey: ['public-settings'], queryFn: fetchPublicSettings });
  const me = useQuery({ queryKey: ['me-customer'], queryFn: () => api.get('/customers/me').then((r) => r.data) });
  const { register, handleSubmit, watch, setValue, getValues, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { name: user?.name || '', phone: user?.phone || '', area: 'Dhaka', paymentMethod: 'cod' },
  });
  const area = watch('area'); const method = watch('paymentMethod');
  // the customer's default saved address (else the first one) fills the form by itself; nothing they already typed is overwritten
  const saved = me.data?.addresses || [];
  const defaultIdx = Math.max(0, saved.findIndex((a) => a.isDefault));
  useEffect(() => {
    if (!me.data) return;
    const a = saved[defaultIdx];
    if (a && !getValues('address')) { setValue('address', a.address || ''); setValue('area', a.area || 'Dhaka'); }
    if (!getValues('name') && me.data.name) setValue('name', me.data.name);
    if (!getValues('phone') && me.data.phone) setValue('phone', me.data.phone);
  }, [me.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const accounts = settings.data?.paymentAccounts || [];
  const methodAccounts = accounts.filter((a) => a.method === method);
  const accountId = watch('paymentAccountId') || (methodAccounts.length === 1 ? methodAccounts[0].id : '');
  const ship = useMemo(() => {
    if (!settings.data) return 0;
    return /dhaka|ঢাকা/i.test(area || '') ? settings.data.shipping.insideDhaka : settings.data.shipping.outsideDhaka;
  }, [area, settings.data]);

  if (isStaff) return <StaffNoShop />;
  if (!cart.items.length) return <div className="p-10 text-center">Your cart is empty.</div>;
  const methods = ['cod', 'bank', 'bkash', 'rocket', 'nagad'].filter((m) => settings.data?.paymentMethods?.[m]);

  const submit = async (v) => {
    const body = {
      requestId: rid.current,
      items: cart.items.map((i) => ({ bookId: i._id, quantity: i.quantity })),
      paymentMethod: v.paymentMethod,
      deliveryAddress: { name: v.name, phone: v.phone, address: v.address, area: v.area },
      note: v.note || undefined,
      ...(v.paymentMethod !== 'cod' && accountId ? { paymentAccountId: accountId } : {}),
      ...(v.paymentMethod !== 'cod' && v.paymentReference ? { paymentReference: v.paymentReference } : {}),
    };
    const r = await act(() => placeOrder(api, body), 'Order placed!');
    if (r) {
      if (v.saveAddress) {
        try {
          const saved = (me.data?.addresses || []).map((a) => ({ label: a.label || 'Home', address: a.address, area: a.area || 'Dhaka', isDefault: !!a.isDefault }));
          await api.patch('/customers/me', { addresses: [...saved, { label: 'Home', address: v.address, area: v.area, isDefault: saved.length === 0 }] });
        } catch { /* the order is placed; saving the address is optional */ }
      }
      cart.clear(); nav(`/account/orders/${r.order._id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2 bg-base-100 p-4 rounded-box space-y-3">
        <h1 className="text-xl font-bold">Delivery details</h1>
        {me.data?.addresses?.length > 0 && (
          <Field label="Saved addresses">
            <select className="select select-bordered w-full" defaultValue={String(defaultIdx)} onChange={(e) => { const a = me.data.addresses[Number(e.target.value)]; if (a) { setValue('address', a.address); setValue('area', a.area || 'Dhaka'); } }}>
              <option value="">Choose a saved address…</option>
              {me.data.addresses.map((a, i) => <option key={i} value={i}>{a.label || 'Address'}: {a.address}</option>)}
            </select>
          </Field>
        )}
        <Field label="Full name" error={errors.name?.message}><input className="input input-bordered w-full" {...register('name', { required: 'Required', minLength: { value: 2, message: 'Too short' } })} /></Field>
        <Field label="Phone (01XXXXXXXXX)" error={errors.phone?.message}><input className="input input-bordered w-full" {...register('phone', { required: 'Required', pattern: { value: /^01\d{9}$/, message: 'Use 01XXXXXXXXX' } })} /></Field>
        <Field label="Area / district" error={errors.area?.message}><input className="input input-bordered w-full" {...register('area', { required: 'Required' })} /></Field>
        <Field label="Full address" error={errors.address?.message}><textarea className="textarea textarea-bordered w-full" {...register('address', { required: 'Required', minLength: { value: 5, message: 'Too short' } })} /></Field>
        <Field label="Note (optional)"><input className="input input-bordered w-full" {...register('note')} /></Field>
        <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox checkbox-sm" {...register('saveAddress')} /><span className="text-sm">Save this address to my account</span></label>
        <div>
          <div className="label-text mb-1">Payment</div>
          <div className="flex flex-wrap gap-3">{methods.map((m) => (
            <label key={m} className="label cursor-pointer gap-2"><input type="radio" className="radio radio-sm" value={m} {...register('paymentMethod')} /><span className="uppercase text-sm">{m === 'cod' ? 'Cash on delivery' : m}</span></label>
          ))}</div>
          {method !== 'cod' && (
            <div className="mt-2 space-y-1">
              {methodAccounts.length ? (
                <>
                  <p className="text-sm opacity-80">Send the money to {methodAccounts.length > 1 ? 'one of these' : 'this'} {methodName(method)} account{methodAccounts.length > 1 ? 's (choose one)' : ''}, then enter the transaction ID below.</p>
                  <PaymentAccounts accounts={accounts} method={method} selectedId={accountId} onSelect={(id) => setValue('paymentAccountId', id)} />
                </>
              ) : (
                <p className="text-sm opacity-80">Payment account details will be shown on your order page after you place the order.</p>
              )}
              <p className="text-sm opacity-80">Staff will verify the transaction ID before processing your order. You can also add it later from your order page.</p>
              <input className="input input-bordered w-full" placeholder="Transaction ID (optional now)" {...register('paymentReference')} />
            </div>
          )}
        </div>
      </div>
      <div className="bg-base-100 p-4 rounded-box h-fit space-y-2">
        <h2 className="font-bold">Summary</h2>
        {cart.items.map((i) => <div key={i._id} className="flex justify-between text-sm"><span>{i.title} × {i.quantity}</span><span>{money(i.price * i.quantity)}</span></div>)}
        <div className="flex justify-between text-sm border-t pt-2"><span>Shipping</span><span>{money(ship)}</span></div>
        <div className="flex justify-between font-bold"><span>Estimated total</span><span>{money(cart.subtotal + ship)}</span></div>
        <p className="text-xs opacity-70">The server confirms final prices and stock when you place the order. Placing an order does not mean payment has been received.</p>
        <button className="btn btn-primary w-full allow-while-saving" disabled={isSubmitting} aria-busy={isSubmitting}>{isSubmitting && <span className="loading loading-spinner loading-sm" />}{isSubmitting ? 'Placing order…' : 'Place order'}</button>
      </div>
    </form>
  );
}
