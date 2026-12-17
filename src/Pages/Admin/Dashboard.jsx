import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
    FaBalanceScale, FaBook, FaBoxes, FaCashRegister, FaChartLine, FaCoins, FaExchangeAlt, FaExclamationTriangle, FaFileInvoiceDollar,
    FaReceipt, FaShoppingBag, FaTruck, FaUndoAlt, FaUsers,
} from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { ErrorBox, Page, Spinner, useDocTitle } from "../../Components/Ui";
import { money, today } from "../../utils/format";
import { rangeOf, DEFAULT_PERIOD } from "../../Components/PeriodPicker";
import { MonthlyProfitChart, PieChart } from "../../Components/Charts";
import useFeatures from "../../Hooks/useFeatures";
import { fillMonths } from "../../utils/period";

const WIDGET_PERMS = ["reports.financial", "reports.sales", "reports.ownSales", "payments.view", "expenses.view", "stock.view", "reports.inventory", "profit.view", "reports.cashBank"];

// icon + colour of every card (full class names so Tailwind keeps them)
const LOOK = {
    stockValue: [FaBoxes, "bg-emerald-600"],
    customerDue: [FaUsers, "bg-orange-500"],
    profitMonth: [FaChartLine, "bg-slate-600"],
    vendorDue: [FaTruck, "bg-rose-500"],
    stockCount: [FaBook, "bg-sky-600"],
    lowStock: [FaExclamationTriangle, "bg-amber-500"],
    sold: [FaShoppingBag, "bg-teal-600"],
    transactions: [FaExchangeAlt, "bg-indigo-600"],
    expenses: [FaReceipt, "bg-red-500"],
    profit: [FaCoins, "bg-purple-600"],
    net: [FaFileInvoiceDollar, "bg-blue-600"],
    returns: [FaUndoAlt, "bg-orange-600"],
    profitLoss: [FaBalanceScale, "bg-cyan-600"],
    closingCash: [FaCashRegister, "bg-green-600"],
};
const TONE = { good: "text-success", bad: "text-error" };
const show = (v, kind) => (kind === "money" ? money(v) : Number(v || 0).toLocaleString("en-US"));

// Profit (green) and loss (red) for each month of a year
const YearChart = ({ api }) => {
    const [year, setYear] = useState(Number(today().slice(0, 4)));
    const q = useQuery({ queryKey: ["trend-year", year], queryFn: () => api.get("/reports/trend", { params: { granularity: "month", from: `${year}-01-01`, to: `${year}-12-31` } }).then((r) => r.data), retry: false });
    const rows = q.data ? fillMonths(year, q.data.tables?.rows || q.data.tables?.trend || Object.values(q.data.tables || {})[0] || [], "operatingProfit") : [];
    const total = rows.reduce((t, r) => t + r.value, 0);
    const years = Array.from({ length: 6 }, (_, i) => Number(today().slice(0, 4)) - i);
    return (
        <section className="bg-base-100 rounded-box p-4 grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Profit and loss by month</h2>
                <select className="select select-bordered select-sm" aria-label="Year" value={year} onChange={(e) => setYear(Number(e.target.value))}>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
            </div>
            {q.isLoading ? <Spinner /> : q.error ? <p className="text-sm opacity-60">This chart is not available (it needs the advanced reports feature to be on).</p> : (
                <>
                    <MonthlyProfitChart rows={rows} title={`Operating profit by month, ${year}`} />
                    <p className="text-sm">Whole year: <b className={total > 0 ? "text-success" : total < 0 ? "text-error" : ""}>{money(total)}</b> <span className="opacity-60">{total < 0 ? "(loss)" : total > 0 ? "(profit)" : ""}</span></p>
                    <p className="text-xs opacity-60">Operating profit = net sales - cost of goods sold - business expenses, month by month. Green is profit, red is loss.</p>
                </>
            )}
        </section>
    );
};

// Units sold, units damaged (both inside the chosen dates) and units in stock right now
const StockPie = ({ api, range }) => {
    const q = useQuery({ queryKey: ["stock-mix", range.from, range.to], queryFn: () => api.get("/reports/stock-mix", { params: { from: range.from, to: range.to } }).then((r) => r.data), retry: false });
    const sl = q.data?.tables?.slices || [];
    return (
        <section className="bg-base-100 rounded-box p-4 grid gap-2">
            <h2 className="font-semibold">Stock: sold, damaged and in stock <span className="opacity-60 font-normal text-sm">({range.label})</span></h2>
            {q.isLoading ? <Spinner /> : q.error ? <p className="text-sm opacity-60">Not available.</p> : (
                <>
                    <PieChart slices={sl.map((x) => ({ name: x.name, value: x.units }))} unit=" units" title="Stock" />
                    <p className="text-xs opacity-60">{q.data.notes?.[0]}</p>
                </>
            )}
        </section>
    );
};


// One card: coloured icon on the left, name and number on the right. Click it for the summary.
const Card = ({ c, onOpen, daily, isToday }) => {
    const [Icon, bg] = LOOK[c.id] || [FaBook, "bg-slate-500"];
    const label = daily && !isToday ? c.label.replace("Today's ", "").replace(/^./, (x) => x.toUpperCase()) : c.label;
    return (
        <button type="button" onClick={() => onOpen(c)} aria-haspopup="dialog" className="dash-card group w-full text-left bg-base-100 rounded-2xl shadow hover:shadow-lg hover:-translate-y-0.5 transition p-4 flex items-center gap-4 min-w-0">
            <span className={`${bg} text-white rounded-xl w-14 h-14 grid place-items-center shrink-0 shadow-md`}><Icon className="text-2xl" /></span>
            <span className="flex-1 min-w-0 text-right">
                <span className="block font-semibold text-base-content/80 truncate">{label}</span>
                <span className={`block text-2xl font-extrabold break-words ${TONE[c.tone] || ""}`}>{show(c.value, c.kind)}</span>
                {c.hint ? <span className="block text-sm opacity-70 truncate">{c.hint}</span> : null}
            </span>
        </button>
    );
};

// The summary shown when a card is clicked
const SummaryModal = ({ c, onClose, isToday }) => {
    const [Icon, bg] = LOOK[c.id] || [FaBook, "bg-slate-500"];
    const closeRef = useRef(null);
    const { summary: s } = c;
    useEffect(() => {
        closeRef.current?.focus();
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);
    const label = isToday || !c.label.startsWith("Today") ? c.label : c.label.replace("Today's ", "");
    return (
        <dialog open className="modal modal-open" aria-label={label}>
            <div className="modal-box w-full max-w-2xl grid gap-3">
                <div className="flex items-center gap-3">
                    <span className={`${bg} text-white rounded-xl w-12 h-12 grid place-items-center`}><Icon className="text-xl" /></span>
                    <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-xl">{label}</h3>
                        <div className={`text-2xl font-extrabold ${TONE[c.tone] || ""}`}>{show(c.value, c.kind)}</div>
                    </div>
                </div>
                <div className="rounded-box border border-base-300 divide-y divide-base-200">
                    {s.rows.map((r) => (
                        <div key={r.label} className="flex justify-between gap-3 px-3 py-2">
                            <span>{r.label}</span>
                            <b className={TONE[r.tone] || ""}>{show(r.value, r.kind)}</b>
                        </div>
                    ))}
                </div>
                {s.table && s.table.rows.length > 0 && (
                    <div>
                        <div className="font-bold mb-1">{s.table.title}</div>
                        <div className="overflow-x-auto rounded-box border border-base-300">
                            <table className="table table-sm">
                                <thead><tr>{s.table.columns.map(([k, l]) => <th key={k}>{l}</th>)}</tr></thead>
                                <tbody>
                                    {s.table.rows.map((r, i) => (
                                        <tr key={i}>{s.table.columns.map(([k, , kind]) => <td key={k} className={kind ? "text-right" : ""}>{kind ? show(r[k], kind) : r[k] ?? "—"}</td>)}</tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
                {s.note && <p className="text-sm opacity-70">{s.note}</p>}
                <div className="modal-action">
                    {s.link && <Link to={s.link} className="btn btn-primary" onClick={onClose}>Open full page →</Link>}
                    <button ref={closeRef} type="button" className="btn" onClick={onClose}>Close</button>
                </div>
            </div>
            <button type="button" className="modal-backdrop" aria-label="Close" onClick={onClose} />
        </dialog>
    );
};

const Dashboard = () => {
    useDocTitle("Dashboard");
    const api = useAxiosSecure();
    const { can } = usePermissions();
    const { enabled } = useFeatures();
    const [date, setDate] = useState(today());
    const [open, setOpen] = useState(null);
    const range = rangeOf(DEFAULT_PERIOD);
    const allowed = can(...WIDGET_PERMS);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["dashboard-summary", date],
        queryFn: () => api.get("/reports/dashboard-summary", { params: { date } }).then((r) => r.data),
        placeholderData: (prev) => prev,
        enabled: allowed,
    });

    if (!allowed) return <Page title="Dashboard"><p className="opacity-70">Welcome. Use the menu to open the screens you have access to.</p></Page>;
    if (isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;
    const isToday = date === data.today;

    return (
        <Page title="Dashboard">
            {data.overall.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                    {data.overall.map((c) => <Card key={c.id} c={c} onOpen={setOpen} />)}
                </div>
            )}

            {data.daily.length > 0 && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
                        <h2 className="text-xl font-extrabold text-primary">{isToday ? "Daily Report" : "Report of a day"}</h2>
                        <div className="flex items-center gap-2">
                            {!isToday && <button type="button" className="btn btn-sm" onClick={() => setDate(data.today)}>Today</button>}
                            <input type="date" aria-label="Report date" className="input input-bordered input-sm" max={data.today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                        {data.daily.map((c) => <Card key={c.id} c={c} onOpen={setOpen} daily isToday={isToday} />)}
                    </div>
                </>
            )}

            {(can("profit.view") && enabled("advancedReports")) && <YearChart api={api} />}
            {can("stock.view", "reports.inventory", "reports.financial") && <StockPie api={api} range={range} />}
            {open && <SummaryModal c={open} isToday={isToday} onClose={() => setOpen(null)} />}
        </Page>
    );
};

export default Dashboard;
