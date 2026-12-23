import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import useAuth from '../../Hooks/useAuth';
import { ErrorBox, Field, Page, Spinner, act, useDocTitle } from '../../Components/Ui';
import LogoSettings from '../../Components/LogoSettings';
import SiteSettings from '../../Components/Settings/SiteSettings';
import AppearanceSettings from '../../Components/Settings/AppearanceSettings';
import CatalogSettings from '../../Components/Settings/CatalogSettings';
import PaymentAccountsSettings from '../../Components/Settings/PaymentAccountsSettings';
import DataBackup from '../../Components/Settings/DataBackup';
import DeleteData from '../../Components/Settings/DeleteData';

const PM = ['cash', 'bank', 'bkash', 'rocket', 'nagad', 'cod'];

export default function Settings() {
  useDocTitle('Settings');
  const api = useAxiosSecure(); const qc = useQueryClient(); const { can } = usePermissions(); const { user } = useAuth();
  const isSuper = user?.role === 'super_admin';
  const [tab, setTab] = useState('general');
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['settings'], queryFn: () => api.get('/settings').then((r) => r.data) });
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  useEffect(() => { if (data) reset(data); }, [data, reset]);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;
  const editable = can('settings.manage');
  const save = async (v) => {
    const body = {
      company: { name: v.company.name, nameBn: v.company.nameBn || '', address: v.company.address, phone: v.company.phone },
      currency: v.currency, timezone: v.timezone,
      invoice: { prefix: v.invoice.prefix, shopNameLanguage: v.invoice.shopNameLanguage || 'en', defaultSize: v.invoice.defaultSize, enableBarcode: !!v.invoice.enableBarcode, enableQr: !!v.invoice.enableQr },
      shipping: { insideDhaka: Number(v.shipping.insideDhaka), outsideDhaka: Number(v.shipping.outsideDhaka) },
      ...(isSuper && { paymentMethods: Object.fromEntries(PM.map((m) => [m, !!v.paymentMethods[m]])), stock: { allowNegativeStock: !!v.stock.allowNegativeStock }, pos: { allowPriceChange: !!v.pos?.allowPriceChange }, expense: { ownerWithdrawalEnabled: !!v.expense?.ownerWithdrawalEnabled } }),
    };
    if (await act(() => api.patch('/settings', body).then((r) => r.data), 'Settings saved')) { qc.invalidateQueries({ queryKey: ['settings'] }); qc.invalidateQueries({ queryKey: ['public-settings'] }); }
  };
  const dis = !editable;
  const refresh = () => { qc.invalidateQueries({ queryKey: ['settings'] }); qc.invalidateQueries({ queryKey: ['public-settings'] }); };
  const TABS = [['general', 'General'], ['site', 'Site content'], ['appearance', 'Appearance'], ['catalog', 'Catalog type'], ...(can('data.backup') ? [['data', 'Data backup'], ['delete', 'Delete data']] : [])];
  return (
    <Page title="Settings">
      {editable && (
        <div role="tablist" className="tabs tabs-box w-fit max-w-full overflow-x-auto">
          {TABS.map(([k, l]) => <button key={k} role="tab" type="button" className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      )}
      {tab === 'site' && editable && <SiteSettings settings={data} onSaved={refresh} />}
      {tab === 'appearance' && editable && <AppearanceSettings settings={data} onSaved={refresh} />}
      {tab === 'catalog' && editable && <CatalogSettings settings={data} onSaved={refresh} />}
      {tab === 'data' && can('data.backup') && <DataBackup />}
      {tab === 'delete' && can('data.backup') && <DeleteData />}
      {tab === 'general' && <LogoSettings />}
      <form onSubmit={handleSubmit(save)} className={`bg-base-100 p-4 rounded-box grid md:grid-cols-2 gap-3 ${tab === 'general' ? '' : 'hidden'}`}>
        <Field label="Shop name (shown everywhere: header, footer, invoices, browser tab)"><input className="input input-bordered w-full" disabled={dis} {...register('company.name')} /></Field>
        <Field label="Shop name in Bangla (দোকানের বাংলা নাম)"><input className="input input-bordered w-full" disabled={dis} {...register('company.nameBn')} /></Field>
        <Field label="Shop name printed on invoice"><select className="select select-bordered w-full" disabled={dis} {...register('invoice.shopNameLanguage')}><option value="en">English</option><option value="bn">Bangla</option><option value="both">Both (Bangla + English)</option></select></Field>
        <Field label="Phone"><input className="input input-bordered w-full" disabled={dis} {...register('company.phone')} /></Field>
        <Field label="Address"><input className="input input-bordered w-full" disabled={dis} {...register('company.address')} /></Field>
        <Field label="Currency"><input className="input input-bordered w-full" disabled={dis} {...register('currency')} /></Field>
        <Field label="Timezone"><input className="input input-bordered w-full" disabled={dis} {...register('timezone')} /></Field>
        <Field label="Invoice prefix (changing it affects new invoices only)"><input className="input input-bordered w-full" disabled={dis} {...register('invoice.prefix')} /></Field>
        <Field label="Default invoice size"><select className="select select-bordered w-full" disabled={dis} {...register('invoice.defaultSize')}><option>A4</option><option>A5</option></select></Field>
        <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" disabled={dis} {...register('invoice.enableBarcode')} />Print barcode</label>
        <label className="label cursor-pointer gap-2 justify-start"><input type="checkbox" className="checkbox" disabled={dis} {...register('invoice.enableQr')} />Print QR verification</label>
        <Field label="Shipping inside Dhaka"><input type="number" className="input input-bordered w-full" disabled={dis} {...register('shipping.insideDhaka')} /></Field>
        <Field label="Shipping outside Dhaka"><input type="number" className="input input-bordered w-full" disabled={dis} {...register('shipping.outsideDhaka')} /></Field>
        <div className="md:col-span-2"><div className="font-semibold mb-1">Payment methods {!isSuper && <span className="text-xs opacity-60">(Super Admin only)</span>}</div>
          <div className="flex flex-wrap gap-4">{PM.map((m) => <label key={m} className="label cursor-pointer gap-2"><input type="checkbox" className="checkbox checkbox-sm" disabled={!isSuper} {...register(`paymentMethods.${m}`)} />{m}</label>)}</div></div>
        <label className="label cursor-pointer gap-2 justify-start md:col-span-2"><input type="checkbox" className="checkbox" disabled={!isSuper} {...register('stock.allowNegativeStock')} />Allow negative stock (not recommended) {!isSuper && <span className="text-xs opacity-60">(Super Admin only)</span>}</label>
        <label className="label cursor-pointer gap-2 justify-start md:col-span-2"><input type="checkbox" className="checkbox" disabled={!isSuper} {...register('pos.allowPriceChange')} />Allow changing a price on a POS sale (when off, the POS shows only the set price) {!isSuper && <span className="text-xs opacity-60">(Super Admin only)</span>}</label>
        <label className="label cursor-pointer gap-2 justify-start md:col-span-2"><input type="checkbox" className="checkbox" disabled={!isSuper} {...register('expense.ownerWithdrawalEnabled')} />Allow the "Owner withdrawal" type in Expenses (when off, it disappears from the Expenses form and the server refuses it) {!isSuper && <span className="text-xs opacity-60">(Super Admin only)</span>}</label>
        {editable && <div className="md:col-span-2"><button className="btn btn-primary" disabled={isSubmitting}>Save settings</button></div>}
      </form>
      {tab === 'general' && <PaymentAccountsSettings settings={data} canEdit={isSuper} />}
    </Page>
  );
}
