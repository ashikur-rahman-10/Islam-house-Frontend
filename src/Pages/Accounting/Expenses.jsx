import React, { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { Badge, DataTable, ErrorBox, Field, Page, Pager, Stat, act, askReason, confirm, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import LoadingButton from "../../Components/LoadingButton";
import DateFilter, { dateLabel, dateParams, todayFilter } from "../../Components/DateFilter";
import { date, money, requestId, today } from "../../utils/format";

const CATS = ["rent", "salary", "utilities", "transport", "printing", "marketing", "packaging", "maintenance", "other"];

const Expenses = () => {
    useDocTitle("Expenses");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [page, setPage] = useState(1);
    const [kindFilter, setKindFilter] = useState("");
    const [range, setRange] = useState(todayFilter()); // starts on today's expenses
    const rid = useRef(requestId());

    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["expenses", page, kindFilter, range.from, range.to],
        queryFn: () => api.get("/expenses", { params: { page, ...(kindFilter && { kind: kindFilter }), ...dateParams(range) } }).then((r) => r.data),
    });

    const {
        register,
        handleSubmit,
        reset,
        watch,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: { kind: "expense", category: "rent", paymentMethod: "cash", expenseDate: today() } });
    const method = watch("paymentMethod");
    const kind = watch("kind");
    const withdrawal = kind === "owner_withdrawal";

    const add = async (v) => {
        const isW = v.kind === "owner_withdrawal";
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
            reset({ kind: v.kind, category: "rent", paymentMethod: "cash", expenseDate: today() });
            rid.current = requestId();
            qc.invalidateQueries({ queryKey: ["expenses"] });
            qc.invalidateQueries({ queryKey: ["accounts"] });
        }
    };

    const voidIt = async (e) => {
        const reason = await askReason(`Void ${e.expenseNumber}?`);
        if (reason && (await act(() => api.post(`/expenses/${e._id}/void`, { reason }).then((r) => r.data), "Voided"))) {
            qc.invalidateQueries({ queryKey: ["expenses"] });
            qc.invalidateQueries({ queryKey: ["accounts"] });
        }
    };

    return (
        <Page
            title="Expenses & owner withdrawals"
            actions={
                <select className="select select-bordered select-sm" aria-label="Filter by type" value={kindFilter} onChange={(e) => { setKindFilter(e.target.value); setPage(1); }}>
                    <option value="">All</option>
                    <option value="expense">Business expenses</option>
                    <option value="owner_withdrawal">Owner withdrawals</option>
                </select>
            }
        >
            {can("expenses.manage") && (
                <form onSubmit={handleSubmit(add)} className="bg-base-100 p-3 rounded-box grid sm:grid-cols-6 gap-2 items-end">
                    <Field label="Type">
                        <select className="select select-bordered select-sm w-full" {...register("kind")}>
                            <option value="expense">Business expense</option>
                            {can("settings.manage") && <option value="owner_withdrawal">Owner withdrawal (malik nilo)</option>}
                        </select>
                    </Field>
                    {!withdrawal && (
                        <Field label="Category">
                            <select className="select select-bordered select-sm w-full" {...register("category")}>
                                {CATS.map((c) => <option key={c}>{c}</option>)}
                            </select>
                        </Field>
                    )}
                    <div className={withdrawal ? "sm:col-span-3" : "sm:col-span-2"}>
                        <Field label={withdrawal ? "Note (e.g. who took it, why)" : "Description"} error={errors.description?.message}>
                            <input className="input input-bordered input-sm w-full" {...register("description", { required: "Required", minLength: { value: 2, message: "Too short" } })} />
                        </Field>
                    </div>
                    <Field label="Amount" error={errors.amount?.message}>
                        <input type="number" step="0.01" className="input input-bordered input-sm w-full" {...register("amount", { required: "Required", min: { value: 0.01, message: "Must be positive" } })} />
                    </Field>
                    <Field label={withdrawal ? "Taken from" : "Paid from"}>
                        <select className="select select-bordered select-sm w-full" {...register("paymentMethod")}>
                            {["cash", "bank", "bkash", "rocket", "nagad"].map((m) => <option key={m}>{m}</option>)}
                        </select>
                    </Field>
                    <Field label="Date">
                        <input type="date" className="input input-bordered input-sm w-full" {...register("expenseDate", { required: true })} />
                    </Field>
                    {method !== "cash" && (
                        <div className="sm:col-span-2">
                            <Field label="Reference">
                                <input className="input input-bordered input-sm w-full" {...register("reference")} />
                            </Field>
                        </div>
                    )}
                    <LoadingButton className="btn btn-primary btn-sm" loading={isSubmitting} loadingText="Saving…">
                        {withdrawal ? "Record withdrawal" : "Add expense"}
                    </LoadingButton>
                    {withdrawal && (
                        <p className="sm:col-span-6 text-xs opacity-70">
                            Owner withdrawals reduce the account balance but are NOT counted as a business expense, so they do not reduce operating profit. Reports show them separately.
                        </p>
                    )}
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
                        <Stat label="Owner withdrawals (posted)" value={money(data.ownerWithdrawalsTotal)} />
                    </div>
                    <DataTable
                        rows={data.items}
                        columns={[
                            { key: "expenseNumber", label: "No." },
                            { key: "expenseDate", label: "Date", render: (e) => date(e.expenseDate) },
                            { key: "kind", label: "Type", render: (e) => (e.kind === "owner_withdrawal" ? <span className="badge badge-warning badge-sm">owner withdrawal</span> : "expense") },
                            { key: "category", label: "Category" },
                            { key: "description", label: "Description" },
                            { key: "paymentMethod", label: "Method" },
                            { key: "amount", label: "Amount", render: (e) => money(e.amount) },
                            { key: "status", label: "Status", render: (e) => <Badge status={e.status} /> },
                            { key: "act", label: "", render: (e) => can("expenses.manage") && e.status === "posted" && <button className="btn btn-xs" onClick={() => voidIt(e)}>Void</button> },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Expenses;
