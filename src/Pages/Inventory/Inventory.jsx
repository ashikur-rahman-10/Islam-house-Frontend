import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import usePermissions from '../../Hooks/usePermissions';
import { adjust, movements, stockList } from '../../api/inventoryApi';
import { DataTable, ErrorBox, Page, Pager, Spinner, Stat, useDocTitle } from '../../Components/Ui';
import StockAdjustModal from '../../Components/Inventory/StockAdjustModal';
import { Link } from 'react-router-dom';
import { date, dateTime, money } from '../../utils/format';
import useSite from '../../Hooks/useSite';

const STATUS = { out: ['badge-error', 'Out of stock'], low: ['badge-warning', 'Low'], ok: ['badge-success', 'In stock'] };
const FILTERS = [['', 'All'], ['low', 'Low'], ['out', 'Out of stock'], ['ok', 'In stock']];
const MOVE = { sale: 'Sold', purchase: 'Received', damage: 'Damaged', adjustment: 'Adjusted', opening: 'Opening stock', return: 'Returned', reserve: 'Reserved', release: 'Released' };

export default function Inventory() {
  useDocTitle('Inventory');
  const { L, catalog } = useSite();
  const api = useAxiosSecure(); const qc = useQueryClient(); const { can } = usePermissions();
  const [tab, setTab] = useState('stock'); const [q, setQ] = useState(''); const [filter, setFilter] = useState(''); const [page, setPage] = useState(1);
  const [action, setAction] = useState(null); // { item, mode }
  const summary = useQuery({ queryKey: ['stock-summary'], queryFn: () => api.get('/inventory/summary').then((r) => r.data) });
  const stock = useQuery({ queryKey: ['stock', q, filter, page], queryFn: () => stockList(api, { q, page, ...(filter && { stock: filter }) }), enabled: tab === 'stock', keepPreviousData: true });
  const batches = useQuery({ queryKey: ['batches', page], queryFn: () => api.get('/inventory/batches', { params: { page } }).then((r) => r.data), enabled: tab === 'batches' });
  const moves = useQuery({ queryKey: ['moves', page], queryFn: () => movements(api, { page }), enabled: tab === 'moves' });
  const done = () => { setAction(null); ['stock', 'stock-summary', 'moves', 'batches'].forEach((k) => qc.invalidateQueries({ queryKey: [k] })); };
  const cur = tab === 'stock' ? stock : tab === 'batches' ? batches : moves;
  const pick = (f) => { setFilter(f); setPage(1); setTab('stock'); };
  const sm = summary.data;

  return (
    <Page title="Inventory" actions={<div role="tablist" className="tabs tabs-box">
      {[['stock', 'Stock'], ['batches', 'Batches'], ['moves', 'History']].map(([k, l]) => <button key={k} role="tab" className={`tab ${tab === k ? 'tab-active' : ''}`} onClick={() => { setTab(k); setPage(1); }}>{l}</button>)}
    </div>}>
      {sm && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button type="button" className="text-left" onClick={() => pick('')}><Stat label={L.items} value={sm.titles} /></button>
          <Stat label="Units in stock" value={sm.unitsOnHand.toLocaleString('en-US')} />
          <button type="button" className="text-left" onClick={() => pick('low')}><Stat label="Low stock" value={<span className={sm.low ? 'text-warning' : ''}>{sm.low}</span>} hint={sm.low ? 'Tap to see them' : 'None'} /></button>
          <button type="button" className="text-left" onClick={() => pick('out')}><Stat label="Out of stock" value={<span className={sm.out ? 'text-error' : ''}>{sm.out}</span>} hint={sm.out ? 'Tap to see them' : 'None'} /></button>
        </div>
      )}

      {tab === 'stock' && (
        <div className="flex flex-wrap items-center gap-2">
          <input className="input input-bordered input-sm w-full sm:w-64" placeholder={`Search ${L.itemsLower} or code`} aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          <div className="join" role="group" aria-label="Stock filter">{FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} className={`btn btn-sm join-item ${filter === k ? 'btn-primary' : ''}`} onClick={() => pick(k)}>{l}</button>)}</div>
          {can('purchases.manage') && <Link to="/admin/purchases" className="btn btn-sm btn-ghost ml-auto">Receive from supplier →</Link>}
        </div>
      )}

      {action && <StockAdjustModal api={api} item={action.item} mode={action.mode} onClose={() => setAction(null)} onDone={done} />}

      {cur.isLoading ? <Spinner /> : cur.error ? <ErrorBox error={cur.error} retry={cur.refetch} /> : tab === 'batches' ? (<>
        <DataTable rows={batches.data.items} columns={[
          { key: 'batchNumber', label: 'Batch' }, { key: 'book', label: L.item, render: (b) => b.book?.title }, { key: 'receivedAt', label: 'Received', render: (b) => dateTime(b.receivedAt) },
          ...(catalog.trackExpiry ? [{ key: 'expiryDate', label: 'Expiry', render: (b) => (b.expiryDate ? date(b.expiryDate) : '—') }] : []),
          { key: 'quantityReceived', label: 'Received qty' }, { key: 'quantityRemaining', label: 'Remaining' }, { key: 'quantityReserved', label: 'Reserved' },
          { key: 'unitCost', label: 'Unit cost', render: (b) => money(b.unitCost) }, { key: 'landedUnitCost', label: 'Landed cost', render: (b) => money(b.landedUnitCost) }, { key: 'status', label: 'Status' },
        ]} /><Pager data={batches.data} page={page} setPage={setPage} /></>) : tab === 'stock' ? (<>
        <DataTable rows={stock.data.items} empty="Nothing matches" columns={[
          { key: 'sku', label: 'Code' }, { key: 'title', label: L.item, render: (b) => (<span>{b.title}{b.isCombo && <span className="badge badge-ghost badge-sm ml-2">Package</span>}</span>) },
          { key: 'stockStatus', label: 'Status', render: (b) => { const [c, t] = STATUS[b.stockStatus] || STATUS.ok; return <span className={`badge ${c} badge-sm whitespace-nowrap`}>{t}</span>; } },
          { key: 'onHand', label: 'In stock', render: (b) => <b className={b.onHand <= 0 ? 'text-error' : ''}>{b.onHand}</b> },
          { key: 'reserved', label: 'Reserved' }, { key: 'available', label: 'Available' }, { key: 'reorderLevel', label: 'Reorder at' },
          ...(can('stock.adjust') ? [{ key: 'act', label: '', render: (b) => b.isCombo ? (<span className="text-xs opacity-60">Counted from the {L.itemsLower} inside</span>) : (
            <div className="flex gap-1 flex-wrap">
              <button className="btn btn-xs btn-success min-h-9" onClick={() => setAction({ item: b, mode: 'add' })}>＋ Add</button>
              <button className="btn btn-xs btn-error btn-outline min-h-9" disabled={b.available <= 0} onClick={() => setAction({ item: b, mode: 'remove' })}>− Remove</button>
              <button className="btn btn-xs min-h-9" onClick={() => setAction({ item: b, mode: 'count' })}>Count</button>
            </div>) }] : []),
        ]} /><Pager data={stock.data} page={page} setPage={setPage} /></>) : (<>
        <DataTable rows={moves.data.items} columns={[
          { key: 'createdAt', label: 'When', render: (m) => dateTime(m.createdAt) }, { key: 'book', label: L.item, render: (m) => m.book?.title },
          { key: 'type', label: 'What', render: (m) => MOVE[m.type] || m.type },
          { key: 'quantityChange', label: 'Change', render: (m) => <b className={m.quantityChange > 0 ? 'text-success' : m.quantityChange < 0 ? 'text-error' : ''}>{m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}</b> },
          { key: 'referenceType', label: 'Source' }, { key: 'reason', label: 'Reason' },
        ]} /><Pager data={moves.data} page={page} setPage={setPage} /></>)}
    </Page>
  );
}
