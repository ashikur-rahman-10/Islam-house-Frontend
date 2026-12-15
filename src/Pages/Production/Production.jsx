import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FaArrowLeft, FaPlus } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Badge, DataTable, ErrorBox, Field, Page, Pager, Stat, act, askReason, confirm, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import LoadingButton from "../../Components/LoadingButton";
import { searchBooks } from "../../api/posApi";
import { money } from "../../utils/format";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"];

// ---------- start a new printing job ----------
const NewJob = ({ onCreated, onCancel }) => {
    const api = useAxiosSecure();
    const [q, setQ] = useState("");
    const [results, setResults] = useState([]);
    const [book, setBook] = useState(null);
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { plannedCopies: "" } });

    useEffect(() => {
        if (q.trim().length < 2 || book) {
            setResults([]);
            return undefined;
        }
        const t = setTimeout(() => searchBooks(api, q).then((r) => setResults(r.items)).catch(() => setResults([])), 250);
        return () => clearTimeout(t);
    }, [q, api, book]);

    const create = async (v) => {
        if (!book) return;
        const job = await act(() => api.post("/production", { bookId: book._id, plannedCopies: Number(v.plannedCopies) }).then((r) => r.data), "Printing job started");
        if (job) onCreated(job._id);
    };

    return (
        <form onSubmit={handleSubmit(create)} className="bg-base-100 p-4 rounded-box space-y-3 max-w-xl">
            <h2 className="font-semibold">Start a new printing</h2>
            <p className="text-sm opacity-70">First choose the book, then how many copies you plan to print. You add the costs (paper, printing, binding...) on the next screen.</p>
            {book ? (
                <div className="flex items-center justify-between bg-base-200 rounded-box p-2 px-3">
                    <b>{book.title}</b>
                    <button type="button" className="btn btn-xs" onClick={() => { setBook(null); setQ(""); }}>Change</button>
                </div>
            ) : (
                <div>
                    <Field label="Book name or code">
                        <input className="input input-bordered w-full" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type at least 2 letters" />
                    </Field>
                    {results.length > 0 && (
                        <ul className="menu bg-base-200 rounded-box mt-1">
                            {results.map((b) => <li key={b._id}><button type="button" onClick={() => setBook(b)}>{b.title}</button></li>)}
                        </ul>
                    )}
                    <p className="text-xs opacity-60 mt-1">New book? Add it under Books first, then come back here.</p>
                </div>
            )}
            <Field label="How many copies will you print?" error={errors.plannedCopies?.message}>
                <input type="number" min="1" className="input input-bordered w-full" {...register("plannedCopies", { required: "Enter the number of copies", min: { value: 1, message: "At least 1" } })} />
            </Field>
            <div className="flex gap-2">
                <LoadingButton className="btn btn-primary" loading={isSubmitting} loadingText="Saving…" disabled={!book}>Start printing job</LoadingButton>
                <button type="button" className="btn" onClick={onCancel}>Cancel</button>
            </div>
        </form>
    );
};

// ---------- add a cost (paper, printing, binding ...) ----------
const AddCost = ({ job, categories, vendors, onDone }) => {
    const api = useAxiosSecure();
    const [newVendor, setNewVendor] = useState(false);
    const [vendorName, setVendorName] = useState("");
    const { register, handleSubmit, reset, setValue, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { category: "paper", vendorId: "", description: "", amount: "", paidNow: "", method: "cash" } });
    const paidNow = Number(watch("paidNow")) > 0;

    const saveVendor = async () => {
        const made = await act(() => api.post("/suppliers", { name: vendorName.trim(), openingBalance: 0 }).then((r) => r.data), "Workshop added");
        if (made) {
            await onDone({ vendorsOnly: true });
            setValue("vendorId", made._id);
            setVendorName("");
            setNewVendor(false);
        }
    };

    const add = async (v) => {
        const body = {
            category: v.category, vendorId: v.vendorId, amount: Number(v.amount), ...(v.description && { description: v.description }),
            ...(Number(v.paidNow) > 0 && { pay: { amount: Number(v.paidNow), method: v.method } }),
        };
        if (await act(() => api.post(`/production/${job._id}/lines`, body).then((r) => r.data), "Cost added")) {
            reset({ category: v.category, vendorId: "", description: "", amount: "", paidNow: "", method: "cash" });
            onDone({});
        }
    };

    return (
        <form onSubmit={handleSubmit(add)} className="bg-base-100 p-4 rounded-box space-y-3">
            <h2 className="font-semibold">Add a cost</h2>
            <div className="grid sm:grid-cols-4 gap-2 items-end">
                <Field label="What is it for?">
                    <select className="select select-bordered w-full" {...register("category")}>
                        {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                    </select>
                </Field>
                <Field label="Who will be paid?" error={errors.vendorId?.message}>
                    <select className="select select-bordered w-full" {...register("vendorId", { required: "Choose who is paid" })}>
                        <option value="">Choose…</option>
                        {vendors.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                    </select>
                </Field>
                <Field label="Total cost" error={errors.amount?.message}>
                    <input type="number" step="0.01" className="input input-bordered w-full" {...register("amount", { required: "Enter the cost", min: { value: 0.01, message: "Must be more than 0" } })} />
                </Field>
                <Field label="Note (optional)">
                    <input className="input input-bordered w-full" {...register("description")} />
                </Field>
            </div>
            <div className="grid sm:grid-cols-4 gap-2 items-end">
                <Field label="Paid right now (leave empty if not paid yet)">
                    <input type="number" step="0.01" className="input input-bordered w-full" {...register("paidNow")} />
                </Field>
                {paidNow && (
                    <Field label="Paid from">
                        <select className="select select-bordered w-full" {...register("method")}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
                    </Field>
                )}
                <LoadingButton className="btn btn-primary" loading={isSubmitting} loadingText="Saving…"><FaPlus /> Add cost</LoadingButton>
                <button type="button" className="btn btn-ghost" onClick={() => setNewVendor(!newVendor)}>Workshop not in the list?</button>
            </div>
            {newVendor && (
                <div className="flex gap-2 items-end bg-base-200 rounded-box p-3">
                    <Field label="New workshop / person name"><input className="input input-bordered w-full" value={vendorName} onChange={(e) => setVendorName(e.target.value)} /></Field>
                    <button type="button" className="btn btn-secondary" disabled={vendorName.trim().length < 2} onClick={saveVendor}>Add</button>
                </div>
            )}
        </form>
    );
};

// ---------- pay a vendor for one cost ----------
const PayBox = ({ job, line, onDone, onClose }) => {
    const api = useAxiosSecure();
    const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({ defaultValues: { amount: line.due, method: "cash", reference: "" } });
    const method = watch("method");
    const pay = async (v) => {
        const body = { amount: Number(v.amount), method: v.method, ...(v.reference && { reference: v.reference }) };
        if (await act(() => api.post(`/production/${job._id}/lines/${line._id}/pay`, body).then((r) => r.data), "Payment recorded")) {
            onDone();
            onClose();
        }
    };
    return (
        <form onSubmit={handleSubmit(pay)} className="bg-base-200 rounded-box p-3 grid sm:grid-cols-5 gap-2 items-end">
            <b className="sm:col-span-5">Pay {line.vendorName} for {line.categoryLabel} (still due {money(line.due)})</b>
            <Field label="Amount" error={errors.amount?.message}>
                <input type="number" step="0.01" className="input input-bordered input-sm w-full" {...register("amount", { required: "Required", min: { value: 0.01, message: "Must be more than 0" }, max: { value: line.due, message: "More than is due" } })} />
            </Field>
            <Field label="Paid from"><select className="select select-bordered select-sm w-full" {...register("method")}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
            {method !== "cash" && <Field label="Transaction reference"><input className="input input-bordered input-sm w-full" {...register("reference", { required: "Required for bank and mobile payments" })} /></Field>}
            <LoadingButton className="btn btn-primary btn-sm" loading={isSubmitting} loadingText="Saving…">Pay</LoadingButton>
            <button type="button" className="btn btn-sm" onClick={onClose}>Close</button>
        </form>
    );
};

// ---------- one printing job ----------
const JobDetail = ({ id, onBack }) => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const [paying, setPaying] = useState(null);
    const list = useQuery({ queryKey: ["production-jobs", 1], queryFn: () => api.get("/production", { params: { page: 1 } }).then((r) => r.data) });
    const job = useQuery({ queryKey: ["production-job", id], queryFn: () => api.get(`/production/${id}`).then((r) => r.data) });
    const vendors = useQuery({ queryKey: ["suppliers"], queryFn: () => api.get("/suppliers").then((r) => r.data) });
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { goodCopies: "", expiryDate: "" } });

    const refresh = () => {
        qc.invalidateQueries({ queryKey: ["production-job", id] });
        qc.invalidateQueries({ queryKey: ["production-jobs"] });
        qc.invalidateQueries({ queryKey: ["suppliers"] });
        qc.invalidateQueries({ queryKey: ["accounts"] });
        qc.invalidateQueries({ queryKey: ["inventory"] });
    };
    const after = ({ vendorsOnly }) => (vendorsOnly ? qc.invalidateQueries({ queryKey: ["suppliers"] }) : refresh());

    if (job.isLoading || vendors.isLoading) return <SkeletonTable />;
    if (job.error) return <ErrorBox error={job.error} retry={job.refetch} />;
    const j = job.data;
    const open = j.status === "open";
    const categories = list.data?.categories || [];

    const removeLine = async (l) => {
        if (await confirm("Remove this cost?", `${l.categoryLabel}: ${money(l.amount)}`, "Yes, remove")) {
            if (await act(() => api.delete(`/production/${id}/lines/${l._id}`).then((r) => r.data), "Removed")) refresh();
        }
    };
    const finish = async (v) => {
        const good = Number(v.goodCopies);
        const unit = j.totalCost / good;
        if (!(await confirm("Books received?", `${good} copies will go into stock. Cost of each copy: ${money(unit)} (total ${money(j.totalCost)}). You cannot add more costs after this.`, "Yes, put in stock"))) return;
        const body = { goodCopies: good, ...(v.expiryDate && { expiryDate: v.expiryDate }) };
        if (await act(() => api.post(`/production/${id}/complete`, body).then((r) => r.data), "Books added to stock")) refresh();
    };
    const cancel = async () => {
        const reason = await askReason("Cancel this printing job?");
        if (reason && (await act(() => api.post(`/production/${id}/cancel`, { reason }).then((r) => r.data), "Job cancelled"))) { refresh(); onBack(); }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
                <button className="btn btn-sm" onClick={onBack}><FaArrowLeft /> All printing jobs</button>
                <b>{j.jobNumber} · {j.bookTitle}</b>
                <Badge status={j.status} />
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Stat label="Total cost so far" value={money(j.totalCost)} />
                <Stat label="Paid" value={money(j.paidTotal)} />
                <Stat label="Still to pay" value={money(j.dueTotal)} />
                <Stat label={open ? "Cost of one copy (expected)" : "Cost of one copy"} value={money(open ? j.expectedUnitCost : j.unitCost)} hint={open ? `if all ${j.plannedCopies} copies are good` : `${j.goodCopies} good copies${j.wastedCopies ? `, ${j.wastedCopies} wasted` : ""}`} />
            </div>
            {open && <p className="text-sm bg-base-100 rounded-box p-3">How it works: 1) add every cost, 2) pay the workshops when you pay them, 3) when the books arrive, press "Books received". The cost of each copy is worked out for you and the books go into stock. These costs are <b>not</b> counted as expenses: they become the cost of the books when you sell them.</p>}

            {open && <AddCost job={j} categories={categories} vendors={vendors.data || []} onDone={after} />}

            <DataTable
                rows={j.lines}
                empty="No costs added yet"
                columns={[
                    { key: "categoryLabel", label: "For" },
                    { key: "vendorName", label: "Paid to" },
                    { key: "description", label: "Note" },
                    { key: "amount", label: "Cost", render: (l) => money(l.amount) },
                    { key: "paidAmount", label: "Paid", render: (l) => money(l.paidAmount) },
                    { key: "due", label: "Still due", render: (l) => <b className={l.due > 0 ? "text-error" : ""}>{money(l.due)}</b> },
                    { key: "act", label: "", render: (l) => (
                        <span className="flex gap-1">
                            {l.due > 0 && j.status !== "cancelled" && <button className="btn btn-xs btn-primary" onClick={() => setPaying(paying === l._id ? null : l._id)}>Pay</button>}
                            {open && l.paidAmount === 0 && <button className="btn btn-xs" onClick={() => removeLine(l)}>Remove</button>}
                        </span>
                    ) },
                ]}
            />
            {paying && j.lines.filter((l) => l._id === paying).map((l) => <PayBox key={l._id} job={j} line={l} onDone={refresh} onClose={() => setPaying(null)} />)}

            {j.byCategory.length > 0 && (
                <section className="bg-base-100 rounded-box p-4">
                    <h2 className="font-semibold mb-2">Cost by type</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-1 text-sm">
                        {j.byCategory.map((c) => <div key={c.category} className="flex justify-between"><span>{c.label}</span><b>{money(c.amount)}</b></div>)}
                    </div>
                </section>
            )}

            {open && (
                <form onSubmit={handleSubmit(finish)} className="bg-base-100 p-4 rounded-box space-y-3">
                    <h2 className="font-semibold">Books received?</h2>
                    <p className="text-sm opacity-70">Count the good copies that arrived at the shop (leave out torn or wasted ones). They go into stock and the cost of one copy is worked out from the total cost.</p>
                    <div className="grid sm:grid-cols-3 gap-2 items-end">
                        <Field label={`Good copies (planned ${j.plannedCopies})`} error={errors.goodCopies?.message}>
                            <input type="number" min="1" className="input input-bordered w-full" {...register("goodCopies", { required: "Enter the number of good copies", min: { value: 1, message: "At least 1" } })} />
                        </Field>
                        <Field label="Expiry date (only if you track expiry)"><input type="date" className="input input-bordered w-full" {...register("expiryDate")} /></Field>
                        <LoadingButton className="btn btn-success" loading={isSubmitting} loadingText="Saving…" disabled={!j.lines.length}>Books received: put in stock</LoadingButton>
                    </div>
                    {j.paidTotal === 0 && <button type="button" className="btn btn-ghost btn-sm text-error" onClick={cancel}>Cancel this printing job</button>}
                </form>
            )}
        </div>
    );
};

const Production = () => {
    useDocTitle("Book production");
    const api = useAxiosSecure();
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [creating, setCreating] = useState(false);

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["production-jobs", page],
        queryFn: () => api.get("/production", { params: { page } }).then((r) => r.data),
        enabled: !selected,
    });

    if (selected) return <Page title="Printing job"><JobDetail id={selected} onBack={() => setSelected(null)} /></Page>;

    return (
        <Page title="Book production" actions={<button className="btn btn-primary btn-sm" onClick={() => setCreating(!creating)}><FaPlus /> New printing</button>}>
            <p className="text-sm opacity-70 max-w-3xl">Use this when you print your own books. Add the cost of paper, printing, cutting, binding and everything else. When the books arrive, the cost of one copy is worked out and the books go into stock.</p>
            {creating && <NewJob onCreated={(id) => { setCreating(false); setSelected(id); }} onCancel={() => setCreating(false)} />}
            {isLoading ? <SkeletonTable /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <DataTable
                        rows={data.items}
                        empty="No printing jobs yet. Press “New printing” to start one."
                        columns={[
                            { key: "jobNumber", label: "Job" },
                            { key: "bookTitle", label: "Book" },
                            { key: "plannedCopies", label: "Copies", render: (j) => (j.status === "completed" ? `${j.goodCopies} good of ${j.plannedCopies}` : j.plannedCopies) },
                            { key: "status", label: "Status", render: (j) => <Badge status={j.status} /> },
                            { key: "totalCost", label: "Total cost", render: (j) => money(j.totalCost) },
                            { key: "unit", label: "Cost of one copy", render: (j) => money(j.status === "completed" ? j.unitCost : j.expectedUnitCost) },
                            { key: "dueTotal", label: "Still to pay", render: (j) => money(j.dueTotal) },
                            { key: "act", label: "", render: (j) => <button className="btn btn-xs btn-primary" onClick={() => setSelected(j._id)}>Open</button> },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Production;
