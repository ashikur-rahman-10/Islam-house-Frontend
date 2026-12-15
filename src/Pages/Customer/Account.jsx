import { useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { ErrorBox, Field, Spinner, act, useDocTitle } from '../../Components/Ui';

export default function Account() {
  useDocTitle('My account');
  const api = useAxiosSecure();
  const qc = useQueryClient();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['me-customer'], queryFn: () => api.get('/customers/me').then((r) => r.data) });
  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { addresses: [] } });
  const { fields, append, remove } = useFieldArray({ control, name: 'addresses' });
  useEffect(() => { if (data) reset({ name: data.name, phone: data.phone || '', addresses: data.addresses || [] }); }, [data, reset]);
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;

  const save = async (v) => {
    const body = { name: v.name, addresses: v.addresses.map((a) => ({ label: a.label || 'Home', address: a.address, area: a.area, isDefault: !!a.isDefault })) };
    if (v.phone) body.phone = v.phone;
    if (await act(() => api.patch('/customers/me', body).then((r) => r.data), 'Profile saved')) qc.invalidateQueries({ queryKey: ['me-customer'] });
  };

  return (
    <form onSubmit={handleSubmit(save)} className="max-w-2xl mx-auto bg-base-100 p-5 rounded-box space-y-3">
      <h1 className="text-xl font-bold">My account</h1>
      <Field label="Name" error={errors.name?.message}><input className="input input-bordered w-full" {...register('name', { required: 'Required' })} /></Field>
      <Field label="Phone (01XXXXXXXXX)" error={errors.phone?.message}><input className="input input-bordered w-full" {...register('phone', { pattern: { value: /^(01\d{9})?$/, message: 'Use 01XXXXXXXXX' } })} /></Field>
      <div className="font-semibold">Addresses</div>
      {fields.map((f, i) => (
        <div key={f.id} className="border rounded-box p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input className="input input-bordered input-sm" placeholder="Label (Home)" {...register(`addresses.${i}.label`)} />
            <input className="input input-bordered input-sm" placeholder="Area / district" {...register(`addresses.${i}.area`, { required: true })} />
          </div>
          <textarea className="textarea textarea-bordered w-full" placeholder="Full address" {...register(`addresses.${i}.address`, { required: true, minLength: 5 })} />
          <div className="flex justify-between"><label className="label cursor-pointer gap-2"><input type="checkbox" className="checkbox checkbox-sm" {...register(`addresses.${i}.isDefault`)} /> Default</label>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(i)}>Remove</button></div>
        </div>
      ))}
      <button type="button" className="btn btn-sm" onClick={() => append({ label: 'Home', address: '', area: 'Dhaka', isDefault: fields.length === 0 })}>+ Add address</button>
      <div><button className="btn btn-primary" disabled={isSubmitting}>Save</button></div>
    </form>
  );
}
