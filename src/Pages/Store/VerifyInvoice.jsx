import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { publicApi } from '../../Hooks/useAxiosSecure';
import { ErrorBox, Spinner, Badge } from '../../Components/Ui';
import { date, money } from '../../utils/format';

// Opened from the invoice QR code. Shows limited, non-sensitive information only.
export default function VerifyInvoice() {
  const { token } = useParams();
  const { data, isLoading, error } = useQuery({ queryKey: ['verify', token], queryFn: () => publicApi.get(`/invoices/verify/${token}`).then((r) => r.data), retry: false });
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} />;
  return (
    <div className="max-w-md mx-auto bg-base-100 p-5 rounded-box space-y-2">
      <div className="text-success font-bold">✔ Genuine invoice</div>
      <div className="text-lg font-bold">{data.company}</div>
      <div>Invoice {data.invoiceNumber} · {date(data.date)}</div>
      <div>Customer: {data.customer || 'Walk-in'}</div>
      <table className="table table-sm"><tbody>{data.items.map((i, n) => <tr key={n}><td>{i.title}</td><td>× {i.quantity}</td><td className="text-right">{money(i.lineTotal)}</td></tr>)}</tbody></table>
      <div className="flex justify-between font-bold"><span>Total</span><span>{money(data.grandTotal)}</span></div>
      <div>Payment: <Badge status={data.paymentStatus} /></div>
    </div>
  );
}
