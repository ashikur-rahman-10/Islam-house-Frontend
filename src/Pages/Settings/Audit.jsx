import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { DataTable, ErrorBox, Page, Pager, Spinner, useDocTitle } from '../../Components/Ui';
import { dateTime } from '../../utils/format';

export default function Audit() {
  useDocTitle('Audit logs');
  const api = useAxiosSecure();
  const [page, setPage] = useState(1); const [entityType, setEntityType] = useState('');
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['audit', page, entityType], queryFn: () => api.get('/audit-logs', { params: { page, ...(entityType && { entityType }) } }).then((r) => r.data) });
  return (
    <Page title="Audit logs" actions={<select className="select select-bordered select-sm" value={entityType} onChange={(e) => { setEntityType(e.target.value); setPage(1); }}><option value="">All</option>{['payment', 'order', 'book', 'user', 'settings', 'purchase', 'expense', 'return', 'account'].map((t) => <option key={t}>{t}</option>)}</select>}>
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <DataTable rows={data.items} columns={[
          { key: 'createdAt', label: 'When', render: (l) => dateTime(l.createdAt) }, { key: 'actorName', label: 'Who', render: (l) => `${l.actorName || ''} (${(l.actorRole || '').replace('_', ' ')})` },
          { key: 'action', label: 'Action' }, { key: 'entityType', label: 'Entity' }, { key: 'reason', label: 'Reason' },
          { key: 'diff', label: 'Change', render: (l) => <code className="text-xs break-all">{JSON.stringify(l.before)} → {JSON.stringify(l.after)}</code> },
        ]} /><Pager data={data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
