import React, { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { FaTimes, FaTrash } from "react-icons/fa";
import useSite from "../../Hooks/useSite";
import { act } from "../Ui";
import { money } from "../../utils/format";

// Add stock for many items in one go. All rows are saved together, or none.
const BulkStockModal = ({ api, onClose, onDone }) => {
    const { L } = useSite();
    const [q, setQ] = useState("");
    const [found, setFound] = useState([]);
    const { register, control, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { reason: "New stock", items: [] } });
    const { fields, append, remove } = useFieldArray({ control, name: "items" });
    const rows = watch("items");

    useEffect(() => {
        if (q.trim().length < 2) return setFound([]);
        const t = setTimeout(() => api.get("/books/manage", { params: { q: q.trim(), limit: 8 } }).then((r) => setFound(r.data.items)).catch(() => setFound([])), 250);
        return () => clearTimeout(t);
    }, [q, api]);

    const add = (b) => {
        if (!fields.some((f) => f.bookId === b._id)) {
            append({ bookId: b._id, title: b.title, quantity: "", unitCost: b.costPrice || b.purchaseCost || "" }, { shouldFocus: false });
        }
        setQ("");
        setFound([]);
    };

    const save = async (v) => {
        const items = v.items.map((i) => ({ bookId: i.bookId, quantity: Number(i.quantity), unitCost: Number(i.unitCost) }));
        const r = await act(() => api.post("/inventory/bulk-add", { reason: v.reason, items }).then((x) => x.data), "Stock added");
        if (r) onDone();
    };

    const units = rows.reduce((s, r) => s + (Number(r.quantity) || 0), 0);
    const value = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitCost) || 0), 0);

    return (
        <div className="modal modal-open modal-bottom sm:modal-middle" role="dialog" aria-modal="true" aria-label="Add stock for many">
            <form onSubmit={handleSubmit(save)} className="modal-box w-full max-w-3xl h-dvh max-h-dvh sm:h-auto sm:max-h-[92dvh] rounded-none sm:rounded-box p-0 flex flex-col">
                <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-base-300">
                    <h2 className="text-lg">Add stock for many</h2>
                    <button type="button" className="btn btn-sm btn-ghost btn-square" aria-label="Close" onClick={onClose}><FaTimes /></button>
                </div>
                <div className="overflow-y-auto min-h-0 flex-1 p-4 grid content-start gap-3">
                    <input
                        className="input input-bordered w-full" placeholder={`Search ${L.itemsLower} to add`} aria-label="Search to add"
                        value={q} onChange={(e) => setQ(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (found[0]) add(found[0]); } }}
                    />
                    {found.length > 0 && (
                        <ul className="menu w-full bg-base-200 rounded-box flex-nowrap max-h-60 overflow-y-auto">
                            {found.map((b) => (
                                <li key={b._id}>
                                    <button type="button" onClick={() => add(b)} className="flex justify-between gap-2">
                                        <span className="min-w-0 break-words text-left">{b.title}</span>
                                        <span className="shrink-0 opacity-60">stock {b.available}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                    {fields.length === 0 && <p className="text-sm opacity-60">Search and pick every {L.itemLower} that arrived, then type how many.</p>}
                    {fields.map((f, i) => (
                        <div key={f.id} className="grid grid-cols-[1fr_1fr_auto] sm:grid-cols-[1fr_7rem_8rem_auto] gap-2 items-start border-b border-base-300 pb-2">
                            <span className="col-span-3 sm:col-span-1 font-semibold text-sm break-words sm:self-center">{f.title}</span>
                            <label className="grid gap-1">
                                <span className="text-xs opacity-70">Quantity</span>
                                <input type="number" min="1" className={`input input-bordered input-sm w-full ${errors.items?.[i]?.quantity ? "input-error" : ""}`}
                                    {...register(`items.${i}.quantity`, { required: true, min: 1, validate: (v) => Number.isInteger(Number(v)) })} />
                            </label>
                            <label className="grid gap-1">
                                <span className="text-xs opacity-70">Cost per piece</span>
                                <input type="number" step="0.01" className={`input input-bordered input-sm w-full ${errors.items?.[i]?.unitCost ? "input-error" : ""}`}
                                    {...register(`items.${i}.unitCost`, { required: true, min: 0.01 })} />
                            </label>
                            <button type="button" className="btn btn-sm btn-ghost btn-square self-end" aria-label={`Remove ${f.title}`} onClick={() => remove(i)}><FaTrash /></button>
                        </div>
                    ))}
                    <label className="grid gap-1">
                        <span className="text-sm">Note</span>
                        <input className="input input-bordered w-full" {...register("reason", { required: true, minLength: 3 })} />
                    </label>
                    {(errors.items || errors.reason) && <p className="text-error text-sm" role="alert">Give a whole quantity and a cost for every row, and a short note.</p>}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-base-300">
                    <span className="text-sm">{fields.length} {L.itemsLower}, {units} pcs, {money(value)}</span>
                    <button className="btn btn-primary allow-while-saving" disabled={!fields.length || isSubmitting}>{isSubmitting ? "Saving…" : "Add stock"}</button>
                </div>
            </form>
        </div>
    );
};

export default BulkStockModal;
