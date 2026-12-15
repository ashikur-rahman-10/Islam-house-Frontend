import { useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import { accounts } from '../../api/paymentsApi';
import { DataTable, ErrorBox, Field, Page, Spinner, act, useDocTitle } from '../../Components/Ui';
import { money } from '../../utils/format';

export default function Accounts() {
  useDocTitle('Accounts');
  const api = useAxiosSecure(); const qc = useQueryClient(); const { can } = usePermissions();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['accounts'], queryFn: () => accounts(api) });
  const { register, handleSubmit, reset, watch, formState: { isSubmitting } } = useForm({ defaultValues: { type: 'bank' } });
  const type = watch('type');
  const add = async (v) => {
    const body = { name: v.name, type: v.type, provider: v.type === 'mobile_financial_service' ? v.provider : null, openingBalance: Number(v.openingBalance) || 0 };
    if (await act(() => api.post('/accounts', body).then((r) => r.data), 'Account created')) { reset(); qc.invalidateQueries({ queryKey: ['accounts'] }); }
  };
  return (
    <Page title="Cash, bank & mobile accounts">
      {can('settings.manage') && (<form onSubmit={handleSubmit(add)} className="bg-base-100 p-3 rounded-box grid sm:grid-cols-5 gap-2 items-end">
        <Field label="Name"><input className="input input-bordered input-sm w-full" {...register('name', { required: true })} /></Field>
        <Field label="Type"><select className="select select-bordered select-sm w-full" {...register('type')}><option value="cash">cash</option><option value="bank">bank</option><option value="mobile_financial_service">mobile (bKash/Rocket/Nagad)</option></select></Field>
        {type === 'mobile_financial_service' ? <Field label="Provider"><select className="select select-bordered select-sm w-full" {...register('provider')}><option>bkash</option><option>rocket</option><option>nagad</option></select></Field> : <div />}
        <Field label="Opening balance"><input type="number" step="0.01" className="input input-bordered input-sm w-full" {...register('openingBalance')} /></Field>
        <button className="btn btn-primary btn-sm" disabled={isSubmitting}>Add account</button></form>)}
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
        <DataTable rows={data} columns={[{ key: 'name', label: 'Account' }, { key: 'type', label: 'Type' }, { key: 'provider', label: 'Provider' },
          ...(data?.[0]?.balance !== undefined ? [{ key: 'openingBalance', label: 'Opening', render: (a) => money(a.openingBalance) }, { key: 'totalIn', label: 'In', render: (a) => money(a.totalIn) }, { key: 'totalOut', label: 'Out', render: (a) => money(a.totalOut) }, { key: 'balance', label: 'Balance', render: (a) => <b>{money(a.balance)}</b> }] : [])]} />)}
    </Page>
  );
}
