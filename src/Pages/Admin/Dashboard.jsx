import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { ErrorBox, Page, Spinner, Stat, act, useDocTitle } from "../../Components/Ui";
import { money, today } from "../../utils/format";
import PeriodPicker, { DEFAULT_PERIOD, rangeOf } from "../../Components/PeriodPicker";
import { MonthlyProfitChart, PieChart } from "../../Components/Charts";
import useFeatures from "../../Hooks/useFeatures";
import { fillMonths } from "../../utils/period";

const WIDGET_PERMS = ["reports.financial", "reports.sales", "reports.ownSales", "payments.view", "expenses.view", "stock.view", "reports.inventory", "profit.view", "reports.cashBank"];

const TONE = { profitMonth: (v) => (v > 0 ? "text-success" : v < 0 ? "text-error" : ""), customerDue: (v) => (v > 0 ? "text-error" : ""), supplierDue: (v) => (v > 0 ? "text-error" : "") };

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

const Widget = ({ w, periodLabel }) => {
    const shown = w.kind === "money" ? money(w.value) : w.value;
    const tone = (TONE[w.id] || ((v) => (w.kind === "money" && v < 0 ? "text-error" : "")))(w.value);
    const value = <span className={tone}>{shown}</span>;
    const hint = w.link ? <Link className="link" to={w.link}>View</Link> : w.hint;
    return (
        <div>
            <Stat label={w.period ? `${w.label} · ${periodLabel}` : w.label} value={value} hint={hint} />
            {w.items && (
                <ul className="text-xs opacity-70 px-4 pb-2 grid gap-0.5">
                    {w.items.map((a) => <li key={a.name} className="flex justify-between"><span>{a.name}</span><span>{money(a.balance)}</span></li>)}
                </ul>
            )}
        </div>
    );
};

// The server sends only the widgets this person may see; "Customize" just chooses which of those to show and in what order.
const Dashboard = () => {
    useDocTitle("Dashboard");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState([]);
    const [period, setPeriod] = useState(DEFAULT_PERIOD);
    const range = rangeOf(period);
    const { enabled } = useFeatures();
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["dashboard-widgets", range.from, range.to],
        queryFn: () => api.get("/reports/dashboard-widgets", { params: { from: range.from, to: range.to } }).then((r) => r.data),
        keepPreviousData: true,
        enabled: can(...WIDGET_PERMS),
    });

    if (!can(...WIDGET_PERMS)) return <Page title="Dashboard"><p className="opacity-70">Welcome. Use the menu to open the screens you have access to.</p></Page>;
    if (isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;

    const start = () => { setDraft(data.layout); setEditing(true); };
    const toggle = (id) => setDraft((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
    const move = (i, dir) => setDraft((d) => { const n = [...d]; const j = i + dir; if (j < 0 || j >= n.length) return d; [n[i], n[j]] = [n[j], n[i]]; return n; });
    const save = async () => {
        if (await act(() => api.put("/reports/dashboard-layout", { layout: draft }).then((r) => r.data), "Dashboard saved")) {
            setEditing(false);
            qc.invalidateQueries({ queryKey: ["dashboard-widgets"] });
        }
    };

    return (
        <Page title="Dashboard" actions={!editing && <button className="btn btn-sm" onClick={start}>Customize</button>}>
            <PeriodPicker value={period} onChange={setPeriod} />
            {editing && (
                <div className="bg-base-100 p-3 rounded-box grid gap-1">
                    <div className="font-medium">Choose what to show</div>
                    {draft.map((id, i) => (
                        <div key={id} className="flex items-center gap-2 min-h-11">
                            <input type="checkbox" className="checkbox checkbox-sm" checked onChange={() => toggle(id)} aria-label={`Hide ${id}`} />
                            <span className="flex-1 text-sm">{data.available.find((a) => a.id === id)?.label}</span>
                            <button className="btn btn-xs min-h-8" onClick={() => move(i, -1)} aria-label="Move up" disabled={i === 0}>↑</button>
                            <button className="btn btn-xs min-h-8" onClick={() => move(i, 1)} aria-label="Move down" disabled={i === draft.length - 1}>↓</button>
                        </div>
                    ))}
                    {data.available.filter((a) => !draft.includes(a.id)).map((a) => (
                        <label key={a.id} className="flex items-center gap-2 min-h-11 opacity-70 cursor-pointer">
                            <input type="checkbox" className="checkbox checkbox-sm" checked={false} onChange={() => toggle(a.id)} />
                            <span className="text-sm">{a.label}</span>
                        </label>
                    ))}
                    <div className="flex gap-2 justify-end mt-2">
                        <button className="btn btn-sm" onClick={() => setEditing(false)}>Cancel</button>
                        <button className="btn btn-sm btn-primary" onClick={save} disabled={!draft.length}>Save</button>
                    </div>
                </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {data.widgets.map((w) => <Widget key={w.id} w={w} periodLabel={range.label} />)}
            </div>
            {(can("profit.view") && enabled("advancedReports")) && <YearChart api={api} />}
            {can("stock.view", "reports.inventory", "reports.financial") && <StockPie api={api} range={range} />}
        </Page>
    );
};

export default Dashboard;
