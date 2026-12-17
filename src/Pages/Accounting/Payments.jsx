import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import { payments, reversePayment, verifyPayment } from '../../api/paymentsApi';
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, act, askReason, confirm, useDocTitle } from '../../Components/Ui';
import { dateTime, money } from '../../utils/format';
import DateFilter, { dateParams, todayFilter } from '../../Components/DateFilter';

export default function Payments() {
  useDocTitle('Payments');
  const api = useAxiosSecure(); const qc = useQueryClient(); const { can } = usePermissions();
  const [status, setStatus] = useState(''); const [page, setPage] = useState(1);
  const [range, setRange] = useState(todayFilter()); // starts on today's payments
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['payments', status, page, range.from, range.to], queryFn: () => payments(api, { page, ...(status && { status }), ...dateParams(range) }) });
  const reload = () => { qc.invalidateQueries({ queryKey: ['payments'] }); qc.invalidateQueries({ queryKey: ['invoice'] }); };
  const verify = async (p, s) => { if (await confirm(`${s === 'verified' ? 'Verify' : 'Reject'} ${p.paymentNumber}?`, `${money(p.amount)} via ${p.method}, ref ${p.transactionReference || '-'}`) && await act(() => verifyPayment(api, p._id, { status: s }), `Payment ${s}`)) reload(); };
  const reverse = async (p) => { const reason = await askReason(`Reverse ${p.paymentNumber}?`); if (reason && await act(() => reversePayment(api, p._id, reason), 'Payment reversed')) reload(); };
  return (
    <Page title="Payments" actions={<select className="select select-bordered select-sm" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All</option><option value="pending">Pending verification</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select>}>
      <p className="text-sm opacity-70">Bank/mobile payments entered by sales staff stay pending and do not count until verified. Verified payments are never edited — use Reverse to correct a mistake.</p>
      <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }} />
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <DataTable rows={data.items} columns={[
          { key: 'paymentNumber', label: 'No.', render: (p) => <Link className="link link-primary font-bold" to={`/admin/payments/${encodeURIComponent(p.paymentNumber)}`}>{p.paymentNumber}</Link> }, { key: 'receivedAt', label: 'Date', render: (p) => dateTime(p.receivedAt) }, { key: 'invoiceNumber', label: 'Invoice' }, { key: 'paymentType', label: 'Type' },
          { key: 'method', label: 'Method' }, { key: 'amount', label: 'Amount', render: (p) => money(p.amount) }, { key: 'transactionReference', label: 'Reference' },
          { key: 'verificationStatus', label: 'Status', render: (p) => <><Badge status={p.verificationStatus} />{p.isReversed && <span className="badge badge-ghost badge-sm ml-1">reversed</span>}</> },
          { key: 'act', label: '', render: (p) => can('payments.collect') && (<div className="flex gap-1">
            {p.verificationStatus === 'pending' && p.paymentType === 'collection' && <><button className="btn btn-xs btn-primary" onClick={() => verify(p, 'verified')}>Verify</button><button className="btn btn-xs" onClick={() => verify(p, 'rejected')}>Reject</button></>}
            {p.verificationStatus === 'verified' && p.paymentType === 'collection' && !p.isReversed && <button className="btn btn-xs btn-error btn-outline" onClick={() => reverse(p)}>Reverse</button>}</div>) },
        ]} /><Pager data={data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
