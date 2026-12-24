import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaPercent, FaTimes } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useSite from "../../Hooks/useSite";
import { ErrorBox, Field, Spinner, act, confirm } from "../Ui";
import { money, today } from "../../utils/format";
import { discountedPrice, ROUND_TO } from "../../utils/price";

const SHOWN = 100;

// Mark some items (or all) and give them the same discount, for an occasion or without one.
const BulkDiscount = ({ onClose, onChanged }) => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { L } = useSite();
    const [all, setAll] = useState(false);
    const [picked, setPicked] = useState(() => new Set());
    const [search, setSearch] = useState("");
    const [result, setResult] = useState(null);
    const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { type: "percent", value: "", name: "", endsOn: "" } });
    const q = useQuery({ queryKey: ["discount-list"], queryFn: () => api.get("/books/discounts").then((r) => r.data) });
    const type = watch("type");
    const value = Number(watch("value"));

    const items = q.data?.items || [];
    const term = search.trim().toLowerCase();
    const found = term ? items.filter((b) => b.search.includes(term) || b.title.toLowerCase().includes(term)) : items;
    const count = all ? items.length : picked.size;
    const toggle = (id) => setPicked((old) => {
        const next = new Set(old);
        if (!next.delete(id)) next.add(id);
        return next;
    });

    const send = async (body, question) => {
        if (!(await confirm(question, `${count} ${L.items.toLowerCase()}`, "Yes"))) return;
        const r = await act(() => api.post("/books/discounts", { ...(all ? { all: true } : { ids: [...picked] }), ...body }, { timeout: 120000 }).then((x) => x.data), "Saved");
        if (!r) return;
        setResult(r);
        qc.invalidateQueries({ queryKey: ["discount-list"] });
        onChanged();
    };
    const apply = (v) => send(
        { type: v.type, value: Number(v.value), ...(v.name.trim() && { name: v.name.trim() }), ...(v.endsOn && { endsOn: v.endsOn }) },
        "Apply this discount?",
    );

    return (
        <section className="bg-base-100 rounded-box p-4 grid gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg flex items-center gap-2"><FaPercent className="text-primary" /> Discount on many</h2>
                <button type="button" className="btn btn-sm btn-ghost btn-square" aria-label="Close" onClick={onClose}><FaTimes /></button>
            </div>

            <form onSubmit={handleSubmit(apply)} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field label="Discount type">
                    <select className="select select-bordered w-full" {...register("type")}>
                        <option value="percent">Percent (%)</option>
                        <option value="amount">Amount (৳)</option>
                    </select>
                </Field>
                <Field label="Discount" error={errors.value?.message}>
                    <input type="number" step="0.01" className="input input-bordered w-full"
                        {...register("value", { required: "Required", min: { value: 0.01, message: "Must be positive" }, validate: (v) => type !== "percent" || Number(v) < 100 || "Below 100" })} />
                </Field>
                <Field label="Occasion name (optional)">
                    <input className="input input-bordered w-full" maxLength={80} {...register("name")} />
                </Field>
                <Field label="Last day (optional)">
                    <input type="date" className="input input-bordered w-full" min={today()} {...register("endsOn")} />
                </Field>
                <p className="text-sm opacity-70 sm:col-span-2 lg:col-span-4">
                    Taken off the MRP and rounded to the nearest {ROUND_TO} taka. With a last day, the old price comes back by itself after it.
                    Nothing goes below its cost price.
                </p>
                <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">
                    <button className="btn btn-primary btn-sm" disabled={!count || isSubmitting}>Apply to {count}</button>
                    <button type="button" className="btn btn-outline btn-error btn-sm" disabled={!count} onClick={() => send({ remove: true }, "Remove the discount?")}>Remove discount</button>
                </div>
            </form>

            {result && (
                <div role="status" className={`alert ${result.skipped.length ? "alert-warning" : "alert-success"}`}>
                    <div className="grid gap-1">
                        <span>{result.updated} changed. {result.skipped.length} left out.</span>
                        {result.skipped.slice(0, 20).map((s, i) => <span key={i} className="text-sm break-words">{s.title}: {s.reason}</span>)}
                    </div>
                </div>
            )}

            {q.isLoading ? <Spinner /> : q.error ? <ErrorBox error={q.error} retry={q.refetch} /> : (
                <>
                    <input className="input input-bordered w-full" placeholder="Search to mark" aria-label="Search to mark" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center text-sm">
                        <label className="flex items-center gap-2 cursor-pointer">
                            <input type="checkbox" className="checkbox checkbox-primary" checked={all} onChange={() => setAll(!all)} /> All ({items.length})
                        </label>
                        <button type="button" className="btn btn-xs" disabled={all || !found.length} onClick={() => setPicked((old) => new Set([...old, ...found.map((b) => b._id)]))}>Mark all found ({found.length})</button>
                        <button type="button" className="btn btn-xs btn-ghost" disabled={all || !picked.size} onClick={() => setPicked(new Set())}>Clear marks</button>
                    </div>
                    <ul className="max-h-96 overflow-y-auto divide-y divide-base-300 border border-base-300 rounded-box">
                        {found.slice(0, SHOWN).map((b) => {
                            const preview = discountedPrice(b.mrp, type, value);
                            return (
                                <li key={b._id}>
                                    <label className="flex items-start gap-3 p-2 cursor-pointer text-sm">
                                        <input type="checkbox" className="checkbox checkbox-sm mt-0.5" disabled={all} checked={all || picked.has(b._id)} onChange={() => toggle(b._id)} />
                                        <span className="flex-1 min-w-0 break-words">
                                            {b.title}
                                            {b.offer && <span className="badge badge-sm badge-secondary ml-2">{b.offer}</span>}
                                        </span>
                                        <span className="shrink-0 text-right">
                                            <span className="block">MRP {money(b.mrp)}</span>
                                            {b.salePrice != null && <span className="block opacity-60">Now {money(b.salePrice)}</span>}
                                            {preview != null && (all || picked.has(b._id)) && <span className="block font-bold text-primary">New {money(preview)}</span>}
                                        </span>
                                    </label>
                                </li>
                            );
                        })}
                    </ul>
                    {found.length > SHOWN && <p className="text-xs opacity-60">The first {SHOWN} are shown. Search to find the others.</p>}
                </>
            )}
        </section>
    );
};

export default BulkDiscount;
