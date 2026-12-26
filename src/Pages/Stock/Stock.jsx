import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaBoxes, FaGift, FaHistory, FaMinusCircle, FaPlusCircle, FaTools, FaClipboardCheck } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import useSite from "../../Hooks/useSite";
import { movements, stockList } from "../../api/inventoryApi";
import { DataTable, ErrorBox, Page, Pager, Spinner, Stat, useDocTitle } from "../../Components/Ui";
import StockAdjustModal from "../../Components/Inventory/StockAdjustModal";
import BulkStockModal from "../../Components/Inventory/BulkStockModal";
import { date, dateTime, money, today } from "../../utils/format";

const STATUS = { out: ["badge-error", "Out of stock"], low: ["badge-warning", "Low"], ok: ["badge-success", "In stock"] };
const FILTERS = [["", "All"], ["low", "Low"], ["out", "Out of stock"], ["ok", "In stock"]];

// What the history shows for each kind of movement: label + colour. A correction is "Added" or "Removed" depending on its sign.
const KIND = {
    purchase: ["Added (purchase)", "badge-success"],
    opening: ["Added (opening stock)", "badge-success"],
    damage: ["Damaged", "badge-error"],
    gift: ["Gift", "badge-secondary"],
    sale: ["Sold", "badge-info"],
    return: ["Returned", "badge-accent"],
    reserve: ["Reserved", "badge-ghost"],
    release: ["Released", "badge-ghost"],
};
const kindOf = (m) => (m.type === "adjustment" ? (m.quantityChange > 0 ? ["Added (correction)", "badge-success"] : ["Removed (correction)", "badge-warning"]) : KIND[m.type] || [m.type, "badge-ghost"]);

const HISTORY_FILTERS = [["", "Everything"], ["purchase", "Added (purchase)"], ["opening", "Opening stock"], ["adjustment", "Corrections"], ["damage", "Damaged"], ["gift", "Gift"], ["sale", "Sold"]];

const shift = (ymd, days) => {
    const d = new Date(`${ymd}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};

const Stock = () => {
    useDocTitle("Stock");
    const { L, catalog } = useSite();
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [tab, setTab] = useState("stock");
    const [q, setQ] = useState("");
    const [filter, setFilter] = useState("");
    const [page, setPage] = useState(1);
    const [action, setAction] = useState(null); // { item, mode }
    const [bulk, setBulk] = useState(false);
    // history filters
    const [type, setType] = useState("");
    const [from, setFrom] = useState(shift(today(), -29));
    const [to, setTo] = useState(today());

    const summary = useQuery({ queryKey: ["stock-summary"], queryFn: () => api.get("/inventory/summary").then((r) => r.data) });
    const stock = useQuery({ queryKey: ["stock", q, filter, page], queryFn: () => stockList(api, { q, page, ...(filter && { stock: filter }) }), enabled: tab === "stock", keepPreviousData: true });
    const batches = useQuery({ queryKey: ["batches", page], queryFn: () => api.get("/inventory/batches", { params: { page } }).then((r) => r.data), enabled: tab === "batches" });
    const moves = useQuery({
        queryKey: ["moves", page, type, from, to],
        queryFn: () => movements(api, { page, ...(type && { type }), ...(from && to && { from, to }) }),
        enabled: tab === "moves",
        keepPreviousData: true,
    });

    const done = () => {
        setAction(null);
        ["stock", "stock-summary", "moves", "batches"].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    };
    const cur = tab === "stock" ? stock : tab === "batches" ? batches : moves;
    const pick = (f) => { setFilter(f); setPage(1); setTab("stock"); };
    const sm = summary.data;
    const totals = moves.data?.totals || {};
    const added = (totals.purchase || 0) + (totals.opening || 0);

    return (
        <Page
            title="Stock"
            actions={
                <div role="tablist" className="tabs tabs-box">
                    {[["stock", "Stock", FaBoxes], ["batches", "Batches", FaClipboardCheck], ["moves", "History", FaHistory]].map(([k, l, Icon]) => (
                        <button key={k} role="tab" className={`tab gap-2 ${tab === k ? "tab-active" : ""}`} onClick={() => { setTab(k); setPage(1); }}><Icon />{l}</button>
                    ))}
                </div>
            }
        >
            {sm && (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <button type="button" className="text-left" onClick={() => pick("")}><Stat label={L.items} value={sm.titles} /></button>
                    <Stat label="Units in stock" value={sm.unitsOnHand.toLocaleString("en-US")} />
                    <button type="button" className="text-left" onClick={() => pick("low")}><Stat label="Low stock" value={<span className={sm.low ? "text-warning" : ""}>{sm.low}</span>} hint={sm.low ? "Tap to see them" : "None"} /></button>
                    <button type="button" className="text-left" onClick={() => pick("out")}><Stat label="Out of stock" value={<span className={sm.out ? "text-error" : ""}>{sm.out}</span>} hint={sm.out ? "Tap to see them" : "None"} /></button>
                </div>
            )}

            {tab === "stock" && (
                <div className="flex flex-wrap items-center gap-2">
                    <input className="input input-bordered input-sm w-full sm:w-64" placeholder={`Search ${L.itemsLower} or code`} aria-label="Search" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
                    <div className="join" role="group" aria-label="Stock filter">
                        {FILTERS.map(([k, l]) => (
                            <button key={k} type="button" aria-pressed={filter === k} className={`btn btn-sm join-item ${filter === k ? "btn-primary" : ""}`} onClick={() => pick(k)}>{l}</button>
                        ))}
                    </div>
                    {can("stock.adjust") && <button type="button" className="btn btn-sm btn-primary" onClick={() => setBulk(true)}>Add stock for many</button>}
                    {can("purchases.manage") && <Link to="/admin/purchases" className="btn btn-sm btn-ghost ml-auto">Receive from supplier →</Link>}
                </div>
            )}

            {tab === "moves" && (
                <div className="bg-base-100 rounded-box shadow p-4 space-y-3 border-l-4 border-secondary">
                    <div className="flex flex-wrap items-end gap-3">
                        <label className="flex flex-col"><span className="label-text text-sm mb-1">From</span><input type="date" className="input input-bordered input-sm" max={to || today()} value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} /></label>
                        <label className="flex flex-col"><span className="label-text text-sm mb-1">To</span><input type="date" className="input input-bordered input-sm" min={from} max={today()} value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} /></label>
                        <label className="flex flex-col"><span className="label-text text-sm mb-1">What</span>
                            <select className="select select-bordered select-sm" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
                                {HISTORY_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                            </select>
                        </label>
                        <button type="button" className="btn btn-sm" onClick={() => { setFrom(""); setTo(""); setType(""); setPage(1); }}>All time</button>
                    </div>
                    {moves.data && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                            <Stat label="Added (pcs)" value={<span className="text-success">{added}</span>} />
                            <Stat label="Damaged (pcs)" value={<span className="text-error">{totals.damage || 0}</span>} />
                            <Stat label="Gifted (pcs)" value={<span className="text-secondary">{totals.gift || 0}</span>} />
                            <Stat label="Sold (pcs)" value={<span className="text-info">{totals.sale || 0}</span>} />
                        </div>
                    )}
                </div>
            )}

            {bulk && <BulkStockModal api={api} onClose={() => setBulk(false)} onDone={() => { setBulk(false); done(); }} />}
            {action && <StockAdjustModal api={api} item={action.item} mode={action.mode} onClose={() => setAction(null)} onDone={done} />}

            {cur.isLoading ? <Spinner /> : cur.error ? <ErrorBox error={cur.error} retry={cur.refetch} /> : tab === "batches" ? (
                <>
                    <DataTable
                        rows={batches.data.items}
                        columns={[
                            { key: "batchNumber", label: "Batch" },
                            { key: "book", label: L.item, render: (b) => b.book?.title },
                            { key: "receivedAt", label: "Received", render: (b) => dateTime(b.receivedAt) },
                            ...(catalog.trackExpiry ? [{ key: "expiryDate", label: "Expiry", render: (b) => (b.expiryDate ? date(b.expiryDate) : "—") }] : []),
                            { key: "quantityReceived", label: "Received qty" },
                            { key: "quantityRemaining", label: "Remaining" },
                            { key: "quantityReserved", label: "Reserved" },
                            { key: "unitCost", label: "Unit cost", render: (b) => money(b.unitCost) },
                            { key: "landedUnitCost", label: "Landed cost", render: (b) => money(b.landedUnitCost) },
                            { key: "status", label: "Status" },
                        ]}
                    />
                    <Pager data={batches.data} page={page} setPage={setPage} />
                </>
            ) : tab === "stock" ? (
                <>
                    <DataTable
                        rows={stock.data.items}
                        empty="Nothing matches"
                        columns={[
                            { key: "sku", label: "Code" },
                            { key: "title", label: L.item, render: (b) => <span className="font-semibold">{b.title}{b.isCombo && <span className="badge badge-ghost badge-sm ml-2">Package</span>}</span> },
                            { key: "stockStatus", label: "Status", render: (b) => { const [c, t] = STATUS[b.stockStatus] || STATUS.ok; return <span className={`badge ${c} badge-sm whitespace-nowrap`}>{t}</span>; } },
                            { key: "onHand", label: "In stock", render: (b) => <b className={b.onHand <= 0 ? "text-error" : ""}>{b.onHand}</b> },
                            { key: "reserved", label: "Reserved" },
                            { key: "available", label: "Available" },
                            { key: "reorderLevel", label: "Reorder at" },
                            ...(can("stock.adjust") ? [{
                                key: "act", label: "",
                                render: (b) => b.isCombo ? (
                                    <span className="text-xs opacity-60">Counted from the {L.itemsLower} inside</span>
                                ) : (
                                    <div className="flex gap-1 flex-wrap">
                                        <button className="btn btn-xs btn-success min-h-9 gap-1" onClick={() => setAction({ item: b, mode: "add" })}><FaPlusCircle />Add</button>
                                        <button className="btn btn-xs btn-error min-h-9 gap-1" disabled={b.available <= 0} onClick={() => setAction({ item: b, mode: "damage" })}><FaTools />Damage</button>
                                        <button className="btn btn-xs btn-secondary min-h-9 gap-1" disabled={b.available <= 0} onClick={() => setAction({ item: b, mode: "gift" })}><FaGift />Gift</button>
                                        <button className="btn btn-xs btn-error btn-outline min-h-9 gap-1" disabled={b.available <= 0} onClick={() => setAction({ item: b, mode: "remove" })}><FaMinusCircle />Remove</button>
                                        <button className="btn btn-xs min-h-9" onClick={() => setAction({ item: b, mode: "count" })}>Count</button>
                                    </div>
                                ),
                            }] : []),
                        ]}
                    />
                    <Pager data={stock.data} page={page} setPage={setPage} />
                </>
            ) : (
                <>
                    <DataTable
                        rows={moves.data.items}
                        empty="No stock changes in this period"
                        columns={[
                            { key: "createdAt", label: "Date", render: (m) => dateTime(m.createdAt) },
                            { key: "book", label: L.item, render: (m) => <span className="font-semibold">{m.book?.title || "—"}</span> },
                            { key: "type", label: "What happened", render: (m) => { const [t, c] = kindOf(m); return <span className={`badge ${c} badge-sm whitespace-nowrap`}>{t}</span>; } },
                            { key: "quantityChange", label: "Pcs", render: (m) => <b className={m.quantityChange > 0 ? "text-success" : m.quantityChange < 0 ? "text-error" : ""}>{m.quantityChange > 0 ? `+${m.quantityChange}` : m.quantityChange}</b> },
                            { key: "reason", label: "Note", render: (m) => m.reason || "—" },
                            { key: "by", label: "By", render: (m) => m.by || "—" },
                        ]}
                    />
                    <Pager data={moves.data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Stock;
