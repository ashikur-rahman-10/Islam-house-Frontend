import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaFileExcel, FaFilePdf } from "react-icons/fa";
import useFeatures from "../../Hooks/useFeatures";
import { isMoney, toneClass } from "../../utils/reportFormat";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useSite from "../../Hooks/useSite";
import usePermissions from "../../Hooks/usePermissions";
import { downloadReport, report } from "../../api/reportsApi";
import { DataTable, ErrorBox, Page, Stat, act, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import LoadingButton from "../../Components/LoadingButton";
import { date, money, monthStart, today } from "../../utils/format";

// [key, label, permissions, needs date range, API path]
const REPORTS = [
    ["sales", "Sales", ["reports.sales", "reports.ownSales", "reports.teamSales", "reports.financial"], true, "sales"],
    ["trend", "Profit history (day / month / year)", ["profit.view"], true, "trend"],
    ["profit-loss", "Profit & loss", ["profit.view"], true, "profit-loss"],
    ["books", "Best-selling & slow-moving books", ["reports.sales", "reports.financial"], true, "books-performance"],
    ["dimension", "Sales by author / publisher / category / employee", ["reports.sales", "reports.financial"], true, "dimension"],
    ["collections", "Collections", ["reports.financial"], true, "collections"],
    ["aging", "Customer due aging", ["reports.financial", "payments.view"], false, "aging"],
    ["dues", "Dues summary", ["reports.financial", "payments.view"], false, "dues"],
    ["reconciliation", "Cash / bank / bKash / Nagad / Rocket reconciliation", ["reports.financial", "payments.view"], true, "reconciliation"],
    ["expiry", "Expiry: expired & expiring soon", ["reports.inventory", "reports.financial", "stock.view"], false, "expiry"],
    ["stock", "Stock & valuation (FIFO)", ["reports.inventory", "reports.financial"], false, "stock"],
    ["expenses", "Expenses", ["reports.financial", "expenses.view"], true, "expenses"],
];
const fmt = (k, v) => {
    if (typeof v === "number") return isMoney(k) ? money(v) : /pct/i.test(k) ? `${v}%` : v;
    if (/date|At$|oldest|lastSold/i.test(k) && v) return date(v);
    return v === null || v === undefined ? "" : String(v);
};
const label = (k) => k.replace(/_/g, " ").replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase());

const shift = (iso, days) => {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};
const presets = () => {
    const t = today();
    const ms = monthStart();
    const lastEnd = shift(ms, -1);
    return [
        ["Today", t, t],
        ["This month", ms, t],
        ["Last month", `${lastEnd.slice(0, 8)}01`, lastEnd],
        ["Last 30 days", shift(t, -29), t],
        ["This year", `${t.slice(0, 4)}-01-01`, t],
        ["All time", "2020-01-01", t],
    ];
};

const ReconciliationTable = ({ rows }) => {
    const [actual, setActual] = useState({});
    return (
        <div className="space-y-2">
            <p className="text-sm opacity-70">Type the real cash count or bank/wallet statement balance to see the variance. Nothing is saved.</p>
            <DataTable
                rows={rows}
                columns={[
                    { key: "account", label: "Account" },
                    { key: "opening", label: "Opening", render: (r) => money(r.opening) },
                    { key: "collections", label: "Collections", render: (r) => money(r.collections) },
                    { key: "refundsAndReversals", label: "Refunds / reversals", render: (r) => money(r.refundsAndReversals) },
                    { key: "expenses", label: "Expenses", render: (r) => money(r.expenses) },
                    { key: "supplierPayments", label: "Supplier payments", render: (r) => money(r.supplierPayments) },
                    { key: "ownerWithdrawals", label: "Owner withdrawals", render: (r) => money(r.ownerWithdrawals) },
                    { key: "systemClosing", label: "System closing", render: (r) => <b>{money(r.systemClosing)}</b> },
                    { key: "difference", label: "Payments vs ledger", render: (r) => (r.difference === 0 ? "OK" : <span className="text-error">{money(r.difference)}</span>) },
                    {
                        key: "actual",
                        label: "Actual balance",
                        render: (r) => (
                            <input type="number" step="0.01" className="input input-bordered input-sm w-32 no-print" aria-label={`Actual balance for ${r.account}`}
                                value={actual[r.account] ?? ""} onChange={(e) => setActual({ ...actual, [r.account]: e.target.value })} />
                        ),
                    },
                    {
                        key: "variance",
                        label: "Variance",
                        render: (r) => {
                            const a = actual[r.account];
                            if (a === undefined || a === "") return "—";
                            const v = Math.round((Number(a) - r.systemClosing) * 100) / 100;
                            return <span className={v === 0 ? "text-success" : "text-error"}>{money(v)}</span>;
                        },
                    },
                ]}
            />
        </div>
    );
};

const Reports = () => {
    useDocTitle("Reports");
    const api = useAxiosSecure();
    const { can } = usePermissions();
    const { L, catalog } = useSite();
    const { enabled } = useFeatures();
    const labelOf = (r) => (r[0] === "books" ? `Best-selling & slow-moving ${L.itemsLower}` : r[0] === "dimension" ? `Sales by ${L.creator.toLowerCase()} / ${L.publisher.toLowerCase()} / ${L.category.toLowerCase()} / employee` : r[1]);
    const ADVANCED = ["trend", "books", "dimension", "aging", "reconciliation"];
    const allowed = REPORTS.filter((r) => can(...r[2]) && (r[0] !== "expiry" || catalog.trackExpiry) && (!ADVANCED.includes(r[0]) || enabled("advancedReports")));
    const [key, setKey] = useState(allowed[0]?.[0] || "sales");
    const [from, setFrom] = useState(monthStart());
    const [to, setTo] = useState(today());
    const [granularity, setGranularity] = useState("day");
    const [dimension, setDimension] = useState("author");
    const [exporting, setExporting] = useState(false);
    const [employeeId, setEmployeeId] = useState("");
    const people = useQuery({ queryKey: ["sales-people"], queryFn: () => api.get("/reports/sales-people").then((r) => r.data), enabled: key === "sales" });

    const cur = REPORTS.find((r) => r[0] === key);
    const rangeError = cur?.[3] && from > to ? "“From” date must not be after “To” date." : "";
    const params = useMemo(
        () => ({
            ...(cur?.[3] && { from, to }),
            ...(key === "trend" && { granularity }),
            ...(key === "dimension" && { dimension }),
            ...(key === "sales" && employeeId && { employeeId }),
        }),
        [cur, from, to, key, granularity, dimension, employeeId],
    );
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["report", key, params],
        queryFn: () => report(api, cur[4], params),
        enabled: !!cur && can(...cur[2]) && !rangeError,
    });

    const exportExcel = async () => {
        setExporting(true);
        await act(() => downloadReport(api, cur[4], params, `${key}-${from}-${to}`), "Excel downloaded");
        setExporting(false);
    };

    return (
        <Page title="Reports & analytics">
            <div className="no-print bg-base-100 rounded-box p-3 space-y-3">
                <div className="flex flex-wrap gap-2 items-end">
                    <label className="flex flex-col text-sm min-w-0 w-full sm:w-auto">
                        Report
                        <select className="select select-bordered select-sm" value={key} onChange={(e) => setKey(e.target.value)}>
                            {allowed.map((r) => (
                                <option key={r[0]} value={r[0]}>{labelOf(r)}</option>
                            ))}
                        </select>
                    </label>
                    {cur?.[3] && (
                        <>
                            <label className="flex flex-col text-sm">From<input type="date" className="input input-bordered input-sm" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
                            <label className="flex flex-col text-sm">To<input type="date" className="input input-bordered input-sm" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></label>
                            {key === "sales" && people.data?.people?.length > 1 && (
                                <label className="flex flex-col text-sm">
                                    {people.data.scope === "team" ? "Team member" : "Employee"}
                                    <select className="select select-bordered select-sm" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                                        <option value="">{people.data.scope === "team" ? "Whole team" : "All employees"}</option>
                                        {people.data.people.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                                    </select>
                                </label>
                            )}
                        </>
                    )}
                    {key === "trend" && (
                        <label className="flex flex-col text-sm">Group by
                            <select className="select select-bordered select-sm" value={granularity} onChange={(e) => setGranularity(e.target.value)}><option value="day">Day</option><option value="month">Month</option><option value="year">Year</option></select>
                        </label>
                    )}
                    {key === "dimension" && (
                        <label className="flex flex-col text-sm">Group by
                            <select className="select select-bordered select-sm" value={dimension} onChange={(e) => setDimension(e.target.value)}>
                                {catalog.showCreator && <option value="author">{L.creator}</option>}{catalog.showPublisher && <option value="publisher">{L.publisher}</option>}<option value="category">{L.category}</option><option value="employee">Employee</option>
                            </select>
                        </label>
                    )}
                </div>
                {cur?.[3] && (
                    <div className="flex flex-wrap gap-2">
                        {presets().map(([name, f, t]) => (
                            <button key={name} type="button" className="btn btn-xs btn-outline" onClick={() => { setFrom(f); setTo(t); }}>{name}</button>
                        ))}
                    </div>
                )}
                <div className="flex flex-wrap gap-2">
                    {enabled("reportExports") && <LoadingButton className="btn btn-sm" loading={exporting} loadingText="Preparing…" disabled={!data} onClick={exportExcel}>
                        <FaFileExcel /> Export Excel
                    </LoadingButton>}
                    <button type="button" className="btn btn-sm" disabled={!data} onClick={() => window.print()}>
                        <FaFilePdf /> Save as PDF
                    </button>
                </div>
                {rangeError && <div role="alert" className="text-error text-sm">{rangeError}</div>}
            </div>

            {isLoading && !rangeError ? <SkeletonTable rows={8} /> : error ? <ErrorBox error={error} retry={refetch} /> : data && (
                <div className="print-area space-y-4">
                    <div>
                        <h2 className="text-lg font-bold">{labelOf(cur)}</h2>
                        {cur[3] && <div className="text-sm opacity-70">{date(from)} – {date(to)}</div>}
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        {Object.entries(data.summary).map(([k, v]) => <Stat key={k} label={label(k)} value={<span className={toneClass(k, v)}>{fmt(k, v)}</span>} />)}
                    </div>
                    {data.notes?.length > 0 && (
                        <div className="alert alert-info text-sm">
                            <ul className="list-disc ml-4">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                        </div>
                    )}
                    {Object.entries(data.tables).map(([name, rows]) => (
                        <div key={name}>
                            <h3 className="font-bold mb-1">{label(name)}</h3>
                            {name === "reconciliation" ? (
                                <ReconciliationTable rows={rows} />
                            ) : (
                                <DataTable
                                    rows={rows}
                                    columns={(rows[0] ? Object.keys(rows[0]) : []).filter((k) => k !== "customerId").map((k) => ({ key: k, label: label(k), render: (r) => <span className={toneClass(k, r[k])}>{fmt(k, r[k])}</span> }))}
                                />
                            )}
                        </div>
                    ))}
                </div>
            )}
        </Page>
    );
};

export default Reports;
