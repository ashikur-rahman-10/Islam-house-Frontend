import React, { useEffect, useMemo, useRef, useState } from "react";
import { FaTrashAlt } from "react-icons/fa";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import KeySelect from "./POS/KeySelect";
import LoadingButton from "./LoadingButton";
import { searchBooks } from "../api/posApi";
import { act } from "./Ui";
import { money } from "../utils/format";

const MODES = [
    { value: "amount", label: "৳ Taka" },
    { value: "percent", label: "% Percent" },
];
const cents = (n) => Math.round((Number(n) || 0) * 100);

// Edit an invoice in place. Prices of lines already on the invoice stay as they were; quantity, discount, adding and removing items can change.
// Stock and totals are redone by the server in one step, and the reason is saved in the audit log.
const InvoiceEditor = ({ invoice: inv, onClose, onSaved }) => {
    const api = useAxiosSecure();
    const [rows, setRows] = useState(() =>
        inv.items.map((i) => ({ bookId: String(i.bookId), title: i.titleSnapshot, sku: i.skuSnapshot, unitPrice: i.unitPrice, quantity: i.quantity, discount: i.discountAmount || 0, mode: "amount" }))
    );
    const [reason, setReason] = useState("");
    const [q, setQ] = useState("");
    const [results, setResults] = useState([]);
    const [hi, setHi] = useState(0);
    const [saving, setSaving] = useState(false);
    const searchRef = useRef(null);

    useEffect(() => {
        if (q.trim().length < 2) {
            setResults([]);
            return undefined;
        }
        const t = setTimeout(() => searchBooks(api, q.trim()).then((r) => { setResults(r.items); setHi(0); }).catch(() => setResults([])), 200);
        return () => clearTimeout(t);
    }, [q, api]);

    const discC = (r) => (r.mode === "percent" ? Math.round((cents(r.unitPrice) * r.quantity * (Number(r.discount) || 0)) / 100) : cents(r.discount));
    const subtotalC = rows.reduce((s, r) => s + cents(r.unitPrice) * r.quantity, 0);
    const discTotalC = rows.reduce((s, r) => s + discC(r), 0);
    const totalC = subtotalC - discTotalC + cents(inv.shippingFee);
    const received = (Number(inv.paidAmount) || 0) - (Number(inv.refundedAmount) || 0);
    const dueC = totalC - cents(received);
    const problem = !rows.length ? "Keep at least one item" : dueC < 0 ? `The customer already paid ${money(received)}, more than the new total. Keep the total at or above what was paid.` : !inv.customerId && dueC > 0 ? "A walk-in invoice must be paid in full" : reason.trim().length < 3 ? "Write the reason for this change" : "";

    const update = (id, patch) => setRows((cur) => cur.map((r) => (r.bookId === id ? { ...r, ...patch } : r)));
    const add = (b) => {
        setRows((cur) => (cur.some((r) => r.bookId === b._id) ? cur.map((r) => (r.bookId === b._id ? { ...r, quantity: r.quantity + 1 } : r)) : [...cur, { bookId: b._id, title: b.title, sku: b.sku, unitPrice: b.price, quantity: 1, discount: 0, mode: "amount" }]));
        setQ("");
        setResults([]);
    };
    const onSearchKey = (e) => {
        if (e.key === "ArrowDown" && results.length) {
            e.preventDefault();
            setHi((h) => (h + 1) % results.length);
        } else if (e.key === "ArrowUp" && results.length) {
            e.preventDefault();
            setHi((h) => (h - 1 + results.length) % results.length);
        } else if (e.key === "Enter" && results.length) {
            e.preventDefault();
            add(results[hi] || results[0]);
        } else if (e.key === "Escape") {
            setQ("");
            setResults([]);
        }
    };

    const save = async () => {
        if (problem) return;
        setSaving(true);
        const body = {
            reason: reason.trim(),
            items: rows.map((r) => ({ bookId: r.bookId, quantity: r.quantity, ...(r.mode === "percent" ? { discountPercent: Number(r.discount) || 0 } : { discountAmount: Number(r.discount) || 0 }) })),
        };
        const ok = await act(() => api.patch(`/invoices/${inv._id}/edit`, body).then((r) => r.data), "Invoice updated");
        setSaving(false);
        if (ok) onSaved();
    };

    const total = useMemo(() => money(totalC / 100), [totalC]);

    return (
        <dialog open className="modal modal-open" data-theme="light">
            <div className="modal-box w-full max-w-4xl max-h-[92vh] overflow-y-auto text-black">
                <h3 className="font-bold text-lg">{`Edit invoice ${inv.invoiceNumber}`}</h3>
                <p className="text-sm text-black/70">Stock and totals are redone automatically. Prices of items already on the invoice do not change. Payments already received stay as they are.</p>

                <div className="mt-3 relative">
                    <label className="flex flex-col gap-1">
                        <span className="pos-label">Add another item (type 2-3 letters, ↑ ↓ and Enter)</span>
                        <input ref={searchRef} className="input input-bordered w-full" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onSearchKey} placeholder="Search by name or SKU" />
                    </label>
                    {results.length > 0 && (
                        <ul className="absolute z-20 w-full max-h-64 overflow-auto bg-white border border-base-300 shadow-lg rounded-box mt-1 p-1">
                            {results.map((b, n) => (
                                <li key={b._id} onMouseEnter={() => setHi(n)} onMouseDown={(e) => { e.preventDefault(); add(b); }} className={`flex justify-between gap-2 px-3 py-2 rounded-md cursor-pointer ${n === hi ? "bg-primary text-primary-content" : ""}`}>
                                    <span>{b.title} <span className="opacity-70 text-xs">{b.sku}</span></span>
                                    <span className="text-sm">{`${money(b.price)} · stock ${b.available}`}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="space-y-2 mt-3">
                    {rows.map((r, n) => (
                        <div key={r.bookId} className="bg-base-200 rounded-box p-3">
                            <div className="flex justify-between gap-2">
                                <div className="font-semibold">{n + 1}. {r.title} <span className="text-xs font-normal text-black/70">{r.sku} · price {money(r.unitPrice)}</span></div>
                                <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${r.title}`} onClick={() => setRows((cur) => cur.filter((x) => x.bookId !== r.bookId))}><FaTrashAlt /></button>
                            </div>
                            <div className="flex flex-wrap items-end gap-3 mt-2">
                                <label className="flex flex-col gap-1">
                                    <span className="pos-label">Quantity</span>
                                    <input type="number" min="1" className="input input-bordered input-sm w-24" value={r.quantity} onFocus={(e) => e.target.select()} onChange={(e) => update(r.bookId, { quantity: Math.max(1, Math.floor(Number(e.target.value)) || 1) })} />
                                </label>
                                <label className="flex flex-col gap-1">
                                    <span className="pos-label">Discount</span>
                                    <input type="number" min="0" className="input input-bordered input-sm w-24" value={r.discount} onFocus={(e) => e.target.select()} onChange={(e) => update(r.bookId, { discount: e.target.value })} />
                                </label>
                                <label className="flex flex-col gap-1">
                                    <span className="pos-label">Discount type</span>
                                    <KeySelect ariaLabel="Discount type" options={MODES} value={r.mode} onChange={(v) => update(r.bookId, { mode: v })} />
                                </label>
                                <div className="ml-auto text-right">
                                    <div className="pos-label">Line total</div>
                                    <div className="font-bold">{money((cents(r.unitPrice) * r.quantity - discC(r)) / 100)}</div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 mt-3">
                    <label className="flex flex-col gap-1">
                        <span className="pos-label">Reason for the change (saved in the audit log)</span>
                        <input className="input input-bordered w-full" maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. customer returned one copy at the counter" />
                    </label>
                    <div className="text-right space-y-1">
                        <div>Old total: <b>{money(inv.grandTotal)}</b></div>
                        <div>New total: <b>{total}</b></div>
                        <div>Already paid: <b>{money(received)}</b></div>
                        <div className={dueC > 0 ? "text-error font-bold" : ""}>New due: <b>{money(Math.max(0, dueC) / 100)}</b></div>
                    </div>
                </div>
                {problem && reason.trim().length >= 3 && <p className="text-error text-sm mt-2" role="alert">{problem}</p>}

                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>Cancel</button>
                    <LoadingButton className="btn btn-primary" loading={saving} loadingText="Saving…" disabled={!!problem} onClick={save}>Save changes</LoadingButton>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop"><button type="button" onClick={onClose} aria-label="Close" /></form>
        </dialog>
    );
};

export default InvoiceEditor;
