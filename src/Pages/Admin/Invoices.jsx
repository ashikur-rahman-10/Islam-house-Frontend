import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, useDocTitle } from '../../Components/Ui';
import { date, money } from '../../utils/format';

export default function Invoices() {
  useDocTitle('Invoices');
  const api = useAxiosSecure();
  const [q, setQ] = useState(''); const [dueOnly, setDueOnly] = useState(false); const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['invoices', q, dueOnly, page], queryFn: () => api.get('/invoices', { params: { q, page, ...(dueOnly && { dueOnly: 'true' }) } }).then((r) => r.data) });
  return (
    <Page title="Invoices" actions={<><input className="input input-bordered input-sm" placeholder="Invoice no / customer / phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      <label className="label cursor-pointer gap-2"><span className="text-sm">Due only</span><input type="checkbox" className="checkbox checkbox-sm" checked={dueOnly} onChange={(e) => { setDueOnly(e.target.checked); setPage(1); }} /></label></>}>
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <DataTable rows={data.items} columns={[
          { key: 'invoiceNumber', label: 'Invoice', render: (r) => <Link className="link" to={`/admin/invoices/${r.invoiceNumber}`}>{r.invoiceNumber}</Link> },
          { key: 'finalizedAt', label: 'Date', render: (r) => date(r.finalizedAt) }, { key: 'saleChannel', label: 'Channel' },
          { key: 'customer', label: 'Customer', render: (r) => r.customerSnapshot?.name || 'Walk-in' },
          { key: 'grandTotal', label: 'Total', render: (r) => money(r.grandTotal) }, { key: 'dueAmount', label: 'Due', render: (r) => money(r.dueAmount) },
          { key: 'paymentStatus', label: 'Status', render: (r) => <Badge status={r.paymentStatus} /> },
        ]} /><Pager data={data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
