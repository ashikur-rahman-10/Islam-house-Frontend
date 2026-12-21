import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import DateFilter, { dateParams, todayFilter } from '../../Components/DateFilter';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import useOrderActions, { NEXT, NEXT_LABEL } from '../../Hooks/useOrderActions';
import { adminOrders } from '../../api/ordersApi';
import { Badge, ErrorBox, Page, Pager, Spinner, useDocTitle } from '../../Components/Ui';
import { dateTime, money } from '../../utils/format';
import useSite from '../../Hooks/useSite';

const TABS = [['', 'All'], ['placed', 'New'], ['confirmed', 'Confirmed'], ['processing', 'Processing'], ['shipped', 'Shipped'], ['delivered', 'Delivered'], ['cancelled', 'Cancelled']];
// a coloured edge says at a glance where each order stands
const EDGE = { placed: 'border-info bg-info/5', confirmed: 'border-primary', processing: 'border-warning', shipped: 'border-secondary', delivered: 'border-success', cancelled: 'border-error opacity-70' };

function OrderRow({ o, advance, cancel }) {
  const items = o.items?.map((i) => `${i.titleSnapshot} ×${i.quantity}`).join(', ');
  const open = ['placed', 'confirmed', 'processing'].includes(o.orderStatus);
  return (
    <div className={`bg-base-100 rounded-box shadow-sm border-l-4 p-3 grid gap-3 md:grid-cols-[8.5rem_11rem_1fr_8.5rem_auto] items-center ${EDGE[o.orderStatus] || ''}`}>
      <div>
        <Link to={`/admin/orders/${o._id}`} className="font-bold text-lg link link-hover leading-tight">{o.orderNumber}</Link>
        <div className="text-xs opacity-60">{dateTime(o.createdAt)}</div>
        {o.orderStatus === 'placed' && <span className="badge badge-info badge-sm mt-1 animate-pulse">NEW</span>}
      </div>
      <div className="min-w-0">
        <div className="font-semibold truncate">{o.customer?.name || '—'}</div>
        <div className="text-xs opacity-70">{o.customer?.phone}</div>
      </div>
      <Link to={`/admin/orders/${o._id}`} className="text-sm line-clamp-2 hover:underline min-w-0">{items}</Link>
      <div>
        <div className="font-bold text-lg">{money(o.grandTotal)}</div>
        <div className="flex gap-1 items-center flex-wrap"><span className="text-xs uppercase opacity-70">{o.paymentMethod}</span><Badge status={o.paymentStatus} /></div>
      </div>
      <div className="flex flex-col items-start md:items-end gap-1">
        <Badge status={o.orderStatus} />
        <div className="flex gap-1 flex-wrap md:justify-end">
          {NEXT[o.orderStatus] && <button className="btn btn-sm btn-primary" onClick={() => advance(o)}>{NEXT_LABEL[o.orderStatus]}</button>}
          <Link to={`/admin/orders/${o._id}`} className="btn btn-sm btn-ghost border-base-300">Details</Link>
          {o.invoiceNumber && <Link className="btn btn-sm btn-ghost border-base-300" to={`/admin/invoices/${o.invoiceNumber}`}>Invoice</Link>}
          {open && <button className="btn btn-sm btn-ghost text-error" onClick={() => cancel(o)}>Cancel</button>}
        </div>
      </div>
    </div>
  );
}

export default function AdminOrders() {
  useDocTitle('Online orders');
  const api = useAxiosSecure(); const qc = useQueryClient();
  const { L } = useSite();
  const [sp] = useSearchParams();
  const [status, setStatus] = useState(sp.get('status') || ''); const [page, setPage] = useState(1);
  // today's orders by default; coming from the "waiting to be confirmed" alert it shows ALL dates, so no waiting order is hidden
  const [range, setRange] = useState(sp.get('status') ? { from: '', to: '', quick: '' } : todayFilter());
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['admin-orders', status, page, range.from, range.to], queryFn: () => adminOrders(api, { status, page, ...dateParams(range) }) });
  const reload = () => { qc.invalidateQueries({ queryKey: ['admin-orders'] }); qc.invalidateQueries({ queryKey: ['admin-order'] }); qc.invalidateQueries({ queryKey: ['orders-new'] }); }; // the alert goes away at once
  const { advance, cancel } = useOrderActions(reload);

  return (
    <Page title="Online orders">
      <div role="tablist" className="flex gap-1 flex-wrap">
        {TABS.map(([v, label]) => (
          <button key={v} type="button" role="tab" aria-selected={status === v} className={`btn btn-sm ${status === v ? 'btn-primary' : 'btn-ghost bg-base-100'}`} onClick={() => { setStatus(v); setPage(1); }}>{label}</button>
        ))}
      </div>
      <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }} />
      {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (<>
        <div className="grid gap-2">
          {data.items.map((o) => <OrderRow key={o._id} o={o} advance={advance} cancel={cancel} L={L} />)}
          {!data.items.length && <div className="bg-base-100 rounded-box p-8 text-center opacity-70">No orders for this period</div>}
        </div>
        <Pager data={data} page={page} setPage={setPage} />
      </>)}
    </Page>
  );
}
