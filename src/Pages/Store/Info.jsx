import { useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { publicApi } from '../../Hooks/useAxiosSecure';
import { Field, act, useDocTitle } from '../../Components/Ui';

const FAQ = [
  ['How long does delivery take?', 'Usually 2–3 days inside Dhaka and 3–5 days elsewhere after your order is shipped.'],
  ['How can I pay?', 'Cash on delivery, or send money by bank / bKash / Rocket / Nagad and give us the transaction ID.'],
  ['Can I cancel my order?', 'Yes, from your order page until it starts processing.'],
];

export default function Info() {
  const { page } = useParams();
  useDocTitle('Help');
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();
  const send = async (v) => { if (await act(() => publicApi.post('/support', v), 'Message sent. We will contact you soon.')) reset(); };

  if (page === 'faq') return <div className="bg-base-100 p-5 rounded-box space-y-3"><h1 className="text-xl font-bold">FAQ</h1>
    {FAQ.map(([q, a]) => <div key={q}><div className="font-semibold">{q}</div><p className="opacity-80">{a}</p></div>)}</div>;

  if (page === 'returns') return <div className="bg-base-100 p-5 rounded-box space-y-2"><h1 className="text-xl font-bold">Return policy</h1>
    <p>Contact us within 7 days of delivery if an item is damaged or wrong. Approved returns are refunded after we receive the item; if you still owe us a balance, the returned value is first deducted from it.</p></div>;

  return (
    <form onSubmit={handleSubmit(send)} className="max-w-lg mx-auto bg-base-100 p-5 rounded-box space-y-3">
      <h1 className="text-xl font-bold">Contact us</h1>
      <Field label="Name" error={errors.name?.message}><input className="input input-bordered w-full" {...register('name', { required: 'Required', minLength: { value: 2, message: 'Too short' } })} /></Field>
      <Field label="Email" error={errors.email?.message}><input className="input input-bordered w-full" {...register('email', { required: 'Required' })} /></Field>
      <Field label="Phone (optional)" error={errors.phone?.message}><input className="input input-bordered w-full" {...register('phone', { pattern: { value: /^(01\d{9})?$/, message: 'Use 01XXXXXXXXX' } })} /></Field>
      <Field label="Message" error={errors.message?.message}><textarea className="textarea textarea-bordered w-full" {...register('message', { required: 'Required', minLength: { value: 5, message: 'Too short' } })} /></Field>
      <button className="btn btn-primary" disabled={isSubmitting}>Send</button>
    </form>
  );
}
