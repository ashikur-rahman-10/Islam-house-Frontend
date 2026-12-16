import React, { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaArrowLeft, FaSearch, FaUndoAlt } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { createReturn, getInvoice } from "../../api/posApi";
import { DataTable, ErrorBox, Page, Pager, Spinner, Stat, act, useDocTitle } from "../../Components/Ui";
import LoadingButton from "../../Components/LoadingButton";
import DateFilter, { dateLabel, dateParams, todayFilter } from "../../Components/DateFilter";
import { date, dateTime, errMsg, money, requestId } from "../../utils/format";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"];

// Step 1: type the invoice number. Step 2: choose the books that came back, why, and how any refund is paid.
const NewReturn = ({ onBack, onDone }) => {
    const api = useAxiosSecure();
    const [number, setNumber] = useState("");
    const [inv, setInv] = useState(null);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);
    const [rets, setRets] = useState({});
    const [reason, setReason] = useState("");
    const [method, setMethod] = useState("cash");
    const rid = useRef(requestId());
    // invoice picker: pick from the list instead of typing the number. Starts on today's invoices.
    const [range, setRange] = useState(todayFilter());
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const list = useQuery({
        queryKey: ["return-invoices", search, page, range.from, range.to],
        queryFn: () => api.get("/invoices", { params: { page, ...(search && { q: search }), ...dateParams(range) } }).then((r) => r.data),
        enabled: !inv,
        placeholderData: (prev) => prev,
    });

    const load = async (num = number) => {
        setError(""); setInv(null); setRets({});
        if (!String(num).trim()) return;
        setBusy(true);
        try {
            const r = await getInvoice(api, String(num).trim());
            setInv(r.invoice);
        } catch (e) {
            setError(errMsg(e));
        }
        setBusy(false);
    };

    const items = inv ? Object.entries(rets).filter(([, v]) => Number(v.qty) > 0).map(([bookId, v]) => ({ bookId, quantity: Number(v.qty), condition: v.condition || "sellable" })) : [];
    const refundNow = items.reduce((s, it) => {
        const line = inv.items.find((i) => String(i.bookId) === it.bookId);
        return s + (line ? (Number(line.lineTotal) / line.quantity) * it.quantity : 0);
    }, 0);

    const submit = async () => {
        setError("");
        if (!items.length) return setError("Pick at least one book and a quantity");
        if (reason.trim().length < 3) return setError("Write the reason for the return");
        const r = await act(() => createReturn(api, { requestId: rid.current, invoiceId: inv._id, reason: reason.trim(), items, refund: { method } }), "Return recorded");
        if (r) onDone();
    };

    return (
        <div className="space-y-4">
            <button className="btn btn-sm gap-2" onClick={onBack}><FaArrowLeft />Back to returns</button>
            <div className="bg-base-100 rounded-box shadow p-4 border-l-4 border-warning space-y-3">
                <h3 className="font-bold text-lg flex items-center gap-2"><FaUndoAlt className="text-warning" />Find invoice</h3>
                <div className="flex flex-wrap gap-2 items-end">
                    <label className="flex flex-col grow sm:grow-0">
                        <span className="label-text text-sm mb-1">Invoice number</span>
                        <input className="input input-bordered w-full sm:w-72" placeholder="e.g. INV-000123" value={number} onChange={(e) => setNumber(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} />
                    </label>
                    <LoadingButton className="btn btn-primary gap-2" loading={busy} loadingText="Searching…" onClick={() => load()}><FaSearch />Load invoice</LoadingButton>
                </div>
            </div>
            {error && <div className="alert alert-error" role="alert">{error}</div>}

            {!inv && (
                <div className="space-y-3">
                    <h3 className="font-bold text-lg">Or select an invoice</h3>
                    <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }}>
                        <label className="flex flex-col grow sm:grow-0">
                            <span className="label-text text-sm mb-1">Search</span>
                            <input className="input input-bordered input-sm w-full sm:w-64" placeholder="Invoice no / customer / phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                        </label>
                    </DateFilter>
                    {list.isLoading ? <Spinner /> : list.error ? <ErrorBox error={list.error} retry={list.refetch} /> : (
                        <>
                            <DataTable
                                rows={list.data.items}
                                empty="No invoices for this date"
                                columns={[
                                    { key: "invoiceNumber", label: "Invoice", render: (r) => <b>{r.invoiceNumber}</b> },
                                    { key: "finalizedAt", label: "Date", render: (r) => date(r.finalizedAt) },
                                    { key: "customer", label: "Customer", render: (r) => r.customerSnapshot?.name || "Walk-in" },
                                    { key: "grandTotal", label: "Total", render: (r) => money(r.grandTotal) },
                                    { key: "dueAmount", label: "Due", render: (r) => money(r.dueAmount) },
                                    { key: "pick", label: "", render: (r) => <button className="btn btn-warning btn-sm" onClick={() => { setNumber(r.invoiceNumber); load(r.invoiceNumber); }}>Select</button> },
                                ]}
                            />
                            <Pager data={list.data} page={page} setPage={setPage} />
                        </>
                    )}
                </div>
            )}

            {inv && (
                <div className="bg-base-100 rounded-box shadow p-4 space-y-3">
                    <div className="flex flex-wrap justify-between gap-2">
                        <button className="btn btn-sm btn-ghost" onClick={() => { setInv(null); setRets({}); setError(""); }}>← Change invoice</button>
                        <div>
                            <Link className="link link-primary font-bold text-lg" to={`/admin/invoices/${inv.invoiceNumber}`}>{inv.invoiceNumber}</Link>
                            <div className="text-sm">{inv.customerSnapshot?.name || "Walk-in"} · {dateTime(inv.finalizedAt)}</div>
                        </div>
                        <div className="text-right"><div>Total: <b>{money(inv.grandTotal)}</b></div><div>Due: <b className={inv.dueAmount > 0 ? "text-error" : ""}>{money(inv.dueAmount)}</b></div></div>
                    </div>
                    <h4 className="font-bold">Pick the books the customer is returning</h4>
                    {inv.status !== "finalized" ? <div className="alert alert-warning">This invoice cannot be returned (status: {inv.status}).</div> : (
                        <div className="space-y-2">
                            {inv.items.map((i) => (
                                <div key={i.bookId} className="flex flex-wrap gap-2 items-center rounded-box bg-base-200 p-2">
                                    <span className="flex-1 min-w-48 font-semibold">{i.titleSnapshot} <span className="opacity-70 font-normal">(sold {i.quantity})</span></span>
                                    <input type="number" min="0" max={i.quantity} aria-label="Return qty" placeholder="0" className="input input-bordered input-sm w-24" value={rets[i.bookId]?.qty || ""} onChange={(e) => setRets({ ...rets, [i.bookId]: { ...rets[i.bookId], qty: e.target.value } })} />
                                    <select className="select select-bordered select-sm" aria-label="Condition" value={rets[i.bookId]?.condition || "sellable"} onChange={(e) => setRets({ ...rets, [i.bookId]: { ...rets[i.bookId], condition: e.target.value } })}>
                                        <option value="sellable">sellable (restock)</option>
                                        <option value="damaged">damaged (hold)</option>
                                    </select>
                                </div>
                            ))}
                            <label className="flex flex-col">
                                <span className="label-text text-sm mb-1">Reason (required, audited)</span>
                                <input className="input input-bordered w-full" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
                            </label>
                            <label className="flex flex-col max-w-xs">
                                <span className="label-text text-sm mb-1">Refund method</span>
                                <select className="select select-bordered" value={method} onChange={(e) => setMethod(e.target.value)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
                            </label>
                            <p className="text-sm opacity-80">The returned value first reduces what the customer still owes; only the extra is paid back with this method.</p>
                            {items.length > 0 && <div className="rounded-box bg-warning/20 p-3 font-bold">Returned value: {money(refundNow)}</div>}
                            <LoadingButton className="btn btn-warning" loading={false} onClick={submit}>Record return</LoadingButton>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const Returns = () => {
    useDocTitle("Returns");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [page, setPage] = useState(1);
    const [q, setQ] = useState("");
    const [range, setRange] = useState(todayFilter()); // starts on today's returns
    const [creating, setCreating] = useState(false);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["returns", page, q, range.from, range.to],
        queryFn: () => api.get("/returns", { params: { page, ...(q && { q }), ...dateParams(range) } }).then((r) => r.data),
        enabled: !creating,
        placeholderData: (prev) => prev,
    });

    if (creating) {
        return (
            <Page title="New return">
                <NewReturn onBack={() => setCreating(false)} onDone={() => { setCreating(false); qc.invalidateQueries({ queryKey: ["returns"] }); qc.invalidateQueries({ queryKey: ["invoices"] }); qc.invalidateQueries({ queryKey: ["stock"] }); }} />
            </Page>
        );
    }

    return (
        <Page title="Returns & refunds" actions={can("payments.collect") && <button className="btn btn-warning gap-2" onClick={() => setCreating(true)}><FaUndoAlt />New return</button>}>
            <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }}>
                <label className="flex flex-col grow sm:grow-0">
                    <span className="label-text text-sm mb-1">Search</span>
                    <input className="input input-bordered input-sm w-full sm:w-64" placeholder="Invoice no / return no" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
                </label>
            </DateFilter>
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <Stat label="Showing" value={dateLabel(range)} />
                        <Stat label="Returns" value={data.total} />
                        <Stat label="Returned pcs" value={data.totalPcs} />
                        <Stat label="Total refund" value={money(data.totalRefund)} />
                    </div>
                    <DataTable
                        rows={data.items}
                        empty="No returns for this period"
                        columns={[
                            { key: "returnNumber", label: "Return No.", render: (r) => <b>{r.returnNumber}</b> },
                            { key: "createdAt", label: "Date", render: (r) => dateTime(r.createdAt) },
                            { key: "invoiceNumber", label: "Invoice", render: (r) => <Link className="link link-primary" to={`/admin/invoices/${r.invoiceNumber}`}>{r.invoiceNumber}</Link> },
                            { key: "items", label: "Items", render: (r) => r.items.map((i) => `${i.titleSnapshot} × ${i.quantity}${i.condition === "damaged" ? " (damaged)" : ""}`).join(", ") },
                            { key: "totalRefund", label: "Total refund", render: (r) => <b>{money(r.totalRefund)}</b> },
                            { key: "dueReduction", label: "Reduces due", render: (r) => money(r.dueReduction) },
                            { key: "cashRefund", label: "Cash refund", render: (r) => (r.cashRefund > 0 ? `${money(r.cashRefund)} (${r.refundMethod})` : "—") },
                            { key: "reason", label: "Reason" },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Returns;
