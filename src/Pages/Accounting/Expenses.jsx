import React, { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { tr } from "../../Providers/LangProvider";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, Stat, act, askReason, confirm, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import LoadingButton from "../../Components/LoadingButton";
import KeySelect from "../../Components/POS/KeySelect";
import DateFilter, { dateLabel, dateParams, todayFilter } from "../../Components/DateFilter";
import { date, dateTime, errMsg, money, requestId, today } from "../../utils/format";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"].map((m) => ({ value: m, label: m }));
const NEW_CATEGORY = "__new";
const titleCase = (s) => (s || "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

// every box has a clear black title above it
const Label = ({ title, children, className = "" }) => (
    <label className={`flex flex-col gap-1 ${className}`}>
        <span className="pos-label">{title}</span>
        {children}
    </label>
);

// A closer look at one expense: who recorded it and when, from which account, and what happened if it was voided
const ExpenseDetail = ({ id, onClose, onVoid, canVoid }) => {
    const api = useAxiosSecure();
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["expense", id], queryFn: () => api.get(`/expenses/${id}`).then((r) => r.data.expense) });
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    const e = data;
    const Row = ({ k, v }) => (
        <div className="flex justify-between gap-4 py-1.5 border-b border-base-200 last:border-0">
            <span className="text-black/70">{k}</span>
            <span className="font-medium text-right break-words">{v || "—"}</span>
        </div>
    );
    return (
        <dialog open className="modal modal-open" data-theme="light">
            <div className="modal-box max-w-lg text-black">
                {isLoading ? (
                    <Spinner />
                ) : error ? (
                    <ErrorBox error={error} retry={refetch} />
                ) : (
                    <>
                        <div className="flex items-center justify-between gap-2">
                            <h3 className="font-bold text-lg">{e.expenseNumber}</h3>
                            <Badge status={e.status} />
                        </div>
                        <div className="mt-2">
                            <Row k="Type" v={e.kind === "owner_withdrawal" ? "Owner withdrawal" : "Business expense"} />
                            {e.kind !== "owner_withdrawal" && <Row k="Category" v={titleCase(e.category)} />}
                            <Row k="Description" v={e.description} />
                            <Row k="Amount" v={money(e.amount)} />
                            <Row k="Paid from" v={`${e.paymentMethod}${e.accountName ? ` · ${e.accountName}` : ""}`} />
                            <Row k="Expense date" v={date(e.expenseDate)} />
                            {e.reference && <Row k="Reference" v={e.reference} />}
                            <Row k="Recorded by" v={e.createdByName} />
                            <Row k="Recorded at" v={dateTime(e.createdAt)} />
                            {e.status === "voided" && (
                                <>
                                    <Row k="Voided by" v={e.voidedByName} />
                                    <Row k="Voided at" v={dateTime(e.voidedAt)} />
                                    <Row k="Void reason" v={e.voidReason} />
                                </>
                            )}
                        </div>
                    </>
                )}
                <div className="modal-action">
                    {canVoid && e?.status === "posted" && (
                        <button type="button" className="btn btn-outline btn-error" onClick={() => onVoid(e)}>
                            Void
                        </button>
                    )}
                    <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
                        Close (Esc)
                    </button>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop">
                <button type="button" onClick={onClose} aria-label="Close" />
            </form>
        </dialog>
    );
};

const Expenses = () => {
    useDocTitle("Expenses");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [page, setPage] = useState(1);
    const [kindFilter, setKindFilter] = useState("");
    const [catFilter, setCatFilter] = useState("");
    const [search, setSearch] = useState("");
    const [searchTerm, setSearchTerm] = useState("");
    const [range, setRange] = useState(todayFilter()); // starts on today's expenses
    const [openId, setOpenId] = useState(null);
    const [newName, setNewName] = useState("");
    const rid = useRef(requestId());
    const formRef = useRef(null);

    useEffect(() => {
        const t = setTimeout(() => {
            setSearchTerm(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const cats = useQuery({ queryKey: ["expense-categories"], queryFn: () => api.get("/expenses/categories").then((r) => r.data) });
    const categories = cats.data?.categories || [];
    const withdrawalOn = cats.data?.ownerWithdrawalEnabled !== false;
    const canAddCategory = can("expenses.categories") && cats.data?.canAdd;

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["expenses", page, kindFilter, catFilter, searchTerm, range.from, range.to],
        queryFn: () => api.get("/expenses", { params: { page, ...(kindFilter && { kind: kindFilter }), ...(catFilter && { category: catFilter }), ...(searchTerm && { q: searchTerm }), ...dateParams(range) } }).then((r) => r.data),
    });

    const {
        register,
        handleSubmit,
        reset,
        watch,
        setValue,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: { kind: "expense", category: "rent", paymentMethod: "cash", expenseDate: today() } });
    const method = watch("paymentMethod");
    const kind = watch("kind");
    const category = watch("category");
    const withdrawal = kind === "owner_withdrawal";
    useEffect(() => {
        register("kind");
        register("category");
        register("paymentMethod");
    }, [register]);

    // keyboard: Enter (or Tab) moves to the next box in the form; Enter on the last box saves. Ctrl+Enter saves from anywhere.
    const navList = () => [...formRef.current.querySelectorAll("[data-nav]")];
    const goNext = (el) => {
        const all = navList();
        const next = all[all.indexOf(el) + 1];
        if (next) {
            next.focus();
            next.select?.();
        } else formRef.current.requestSubmit();
    };
    const onEnter = (e) => {
        if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        goNext(e.currentTarget);
    };
    const focusFirst = () => setTimeout(() => navList()[1]?.focus(), 60); // the category box (the type box is first)
    useEffect(() => {
        if (cats.data) focusFirst();
    }, [cats.isSuccess]); // eslint-disable-line react-hooks/exhaustive-deps

    // "＋ Add new category": a small window opens (mouse click or Enter)
    const [catModal, setCatModal] = useState(false);
    const closeCatModal = (keepNew) => {
        setCatModal(false);
        setNewName("");
        if (!keepNew && watch("category") === NEW_CATEGORY) setValue("category", categories[0] || "rent");
        setTimeout(() => navList()[1]?.focus(), 40);
    };
    const saveCategory = async () => {
        const name = newName.trim();
        if (name.length < 2) return toast.error(tr("Type the new category name (at least 2 letters)"));
        const r = await act(() => api.post("/expenses/categories", { name }).then((x) => x.data), "Category added");
        if (!r) return;
        await qc.invalidateQueries({ queryKey: ["expense-categories"] });
        setValue("category", r.name);
        setCatModal(false);
        setNewName("");
        setTimeout(() => navList()[2]?.focus(), 40); // on to the description
    };

    const add = async (v) => {
        const isW = v.kind === "owner_withdrawal";
        if (!isW && v.category === NEW_CATEGORY) return toast.error(tr("Type the new category name and press Enter first"));
        if (isW && !(await confirm("Record owner withdrawal?", `${money(Number(v.amount))} will go out of the ${v.paymentMethod} account. It is not a business expense.`, "Yes, record it"))) return;
        const body = {
            requestId: rid.current,
            kind: v.kind,
            category: isW ? "owner_withdrawal" : v.category,
            description: v.description,
            amount: Number(v.amount),
            paymentMethod: v.paymentMethod,
            expenseDate: new Date(`${v.expenseDate}T12:00:00+06:00`).toISOString(),
            ...(v.reference && { reference: v.reference }),
        };
        if (await act(() => api.post("/expenses", body).then((r) => r.data), isW ? "Owner withdrawal recorded" : "Expense recorded")) {
            reset({ kind: v.kind, category: v.category === NEW_CATEGORY ? "rent" : v.category, paymentMethod: "cash", expenseDate: today(), description: "", amount: "", reference: "" });
            rid.current = requestId();
            qc.invalidateQueries({ queryKey: ["expenses"] });
            qc.invalidateQueries({ queryKey: ["accounts"] });
            qc.invalidateQueries({ queryKey: ["dashboard-summary"] });
            focusFirst();
        }
    };

    const voidIt = async (e) => {
        const reason = await askReason(`Void ${e.expenseNumber}?`);
        if (reason && (await act(() => api.post(`/expenses/${e._id}/void`, { reason }).then((r) => r.data), "Voided"))) {
            setOpenId(null);
            qc.invalidateQueries({ queryKey: ["expenses"] });
            qc.invalidateQueries({ queryKey: ["expense"] });
            qc.invalidateQueries({ queryKey: ["accounts"] });
        }
    };

    const catOptions = [...categories.map((c) => ({ value: c, label: titleCase(c) })), ...(canAddCategory ? [{ value: NEW_CATEGORY, label: "＋ Add new category…" }] : [])];
    const kindOptions = [{ value: "expense", label: "Business expense" }, ...(withdrawalOn && can("settings.manage") ? [{ value: "owner_withdrawal", label: "Owner withdrawal (malik nilo)" }] : [])];
    const noteOf = (e) => (e.kind === "owner_withdrawal" ? <span className="badge badge-warning badge-sm">owner withdrawal</span> : titleCase(e.category));

    return (
        <Page
            title="Expenses"
            actions={
                <>
                    <input className="input input-bordered input-sm w-44" placeholder="Search no. / note" aria-label="Search expenses" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <select className="select select-bordered select-sm" aria-label="Filter by category" value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}>
                        <option value="">All categories</option>
                        {categories.map((c) => <option key={c} value={c}>{titleCase(c)}</option>)}
                    </select>
                    {withdrawalOn && (
                        <select className="select select-bordered select-sm" aria-label="Filter by type" value={kindFilter} onChange={(e) => { setKindFilter(e.target.value); setPage(1); }}>
                            <option value="">All types</option>
                            <option value="expense">Business expenses</option>
                            <option value="owner_withdrawal">Owner withdrawals</option>
                        </select>
                    )}
                </>
            }
        >
            {can("expenses.manage") && (
                <form ref={formRef} onSubmit={handleSubmit(add)} onKeyDown={(e) => e.key === "Enter" && (e.ctrlKey || e.metaKey) && (e.preventDefault(), formRef.current.requestSubmit())} className="pos-card text-black space-y-3" data-theme="light">
                    <h2 className="pos-title">{withdrawal ? "New owner withdrawal" : "New expense"}</h2>
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 items-start">
                        <Label title="Type">
                            <KeySelect data-nav ariaLabel="Type" options={kindOptions} value={kind} onChange={(v) => setValue("kind", v)} onNext={goNext} />
                        </Label>
                        {!withdrawal && (
                            <Label title="Category">
                                <KeySelect data-nav ariaLabel="Category" options={catOptions} value={category} onChange={(v) => setValue("category", v)} onPick={(v) => v === NEW_CATEGORY && setCatModal(true)} onNext={(el) => (watch("category") === NEW_CATEGORY ? setCatModal(true) : goNext(el))} />
                            </Label>
                        )}
                        <Label title={withdrawal ? "Note (who took it, why)" : "Description"} className="lg:col-span-2">
                            <input data-nav className="input input-bordered input-sm w-full" autoComplete="off" onKeyDown={onEnter} {...register("description", { required: "Required", minLength: { value: 2, message: "Too short" } })} />
                            {errors.description && <span className="text-error text-xs">{errors.description.message}</span>}
                        </Label>
                        <Label title="Amount (৳)">
                            <input data-nav type="number" step="0.01" className="input input-bordered input-sm w-full" onFocus={(e) => e.target.select()} onKeyDown={onEnter} {...register("amount", { required: "Required", min: { value: 0.01, message: "Must be positive" } })} />
                            {errors.amount && <span className="text-error text-xs">{errors.amount.message}</span>}
                        </Label>
                        <Label title={withdrawal ? "Taken from" : "Paid from"}>
                            <KeySelect data-nav ariaLabel="Paid from" options={METHODS} value={method} onChange={(v) => setValue("paymentMethod", v)} onNext={goNext} />
                        </Label>
                        <Label title="Date">
                            <input data-nav type="date" className="input input-bordered input-sm w-full" onKeyDown={onEnter} {...register("expenseDate", { required: true })} />
                        </Label>
                        {method !== "cash" && (
                            <Label title="Reference (bank / bKash transaction no.)">
                                <input data-nav className="input input-bordered input-sm w-full" autoComplete="off" onKeyDown={onEnter} {...register("reference")} />
                            </Label>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <LoadingButton className="btn btn-primary btn-sm" loading={isSubmitting} loadingText="Saving…">
                            {withdrawal ? "Record withdrawal" : "Add expense"}
                        </LoadingButton>
                        <span className="text-xs text-black/70">Enter or Tab = next box · ↑ ↓ choose in a list · Enter on the last box saves · Ctrl+Enter saves from anywhere</span>
                    </div>
                    {withdrawal && <p className="text-xs text-black/70">Owner withdrawals reduce the account balance but are NOT counted as a business expense, so they do not reduce operating profit. Reports show them separately.</p>}
                </form>
            )}

            <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }} />

            {isLoading ? (
                <SkeletonTable />
            ) : error ? (
                <ErrorBox error={error} retry={refetch} />
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl">
                        <Stat label={dateLabel(range)} value={`${data.total}`} hint="Records" />
                        <Stat label="Business expenses (posted)" value={money(data.postedTotal)} />
                        {withdrawalOn && <Stat label="Owner withdrawals (posted)" value={money(data.ownerWithdrawalsTotal)} />}
                    </div>
                    <DataTable
                        rows={data.items}
                        columns={[
                            { key: "expenseNumber", label: "No.", render: (e) => <button type="button" className="link link-primary font-medium" onClick={() => setOpenId(e._id)}>{e.expenseNumber}</button> },
                            { key: "expenseDate", label: "Date", render: (e) => date(e.expenseDate) },
                            { key: "category", label: "Category", render: noteOf },
                            { key: "description", label: "Description" },
                            { key: "paymentMethod", label: "Method" },
                            { key: "amount", label: "Amount", render: (e) => money(e.amount) },
                            { key: "createdBy", label: "Recorded by", render: (e) => <div className="leading-tight">{e.createdByName || "—"}<div className="text-xs opacity-60">{dateTime(e.createdAt)}</div></div> },
                            { key: "status", label: "Status", render: (e) => <Badge status={e.status} /> },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
            {catModal && (
                <dialog open className="modal modal-open" data-theme="light">
                    <div className="modal-box max-w-sm text-black space-y-3">
                        <h3 className="font-bold text-lg">New expense category</h3>
                        <Label title="Category name (Enter adds it, Esc cancels)">
                            <input
                                autoFocus
                                className="input input-bordered w-full"
                                maxLength={30}
                                autoComplete="off"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        saveCategory();
                                    } else if (e.key === "Escape") closeCatModal(false);
                                }}
                            />
                        </Label>
                        <div className="modal-action">
                            <button type="button" className="btn" onClick={() => closeCatModal(false)}>Cancel</button>
                            <button type="button" className="btn btn-primary" onClick={saveCategory}>Add category</button>
                        </div>
                    </div>
                    <div className="modal-backdrop"><button type="button" onClick={() => closeCatModal(false)} aria-label="Close" /></div>
                </dialog>
            )}
            {openId && <ExpenseDetail id={openId} canVoid={can("expenses.manage")} onVoid={voidIt} onClose={() => setOpenId(null)} />}
        </Page>
    );
};

export default Expenses;
