import React from "react";
import { Link } from "react-router-dom";
import { date, money } from "../../utils/format";

const count = (n) => Number(n || 0).toLocaleString("en-US");
const dayLabel = (d) => `${Number(d.slice(8))}/${Number(d.slice(5, 7))}`;
const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleString("en-US", { month: "short", timeZone: "UTC" });
const SOURCES = { shop: "Shop", website: "Website", facebook: "Facebook", rokomari: "Rokomari", wafilife: "Wafilife", phone: "Phone", other: "Other" };
const Empty = ({ text = "Nothing to show yet." }) => <p className="text-sm opacity-60 py-6 text-center">{text}</p>;

// Columns drawn with plain boxes: they stretch to any screen width and the text never shrinks.
const Columns = ({ rows, series, label, every = 1 }) => {
    const max = Math.max(1, ...rows.flatMap((r) => series.map((s) => r[s.key])));
    return (
        <figure className="grid gap-2 min-w-0">
            <div className="flex items-end gap-px sm:gap-1 h-40 border-b border-base-300">
                {rows.map((r) => (
                    <div key={r.period} className="flex-1 min-w-0 h-full flex items-end justify-center gap-0.5" title={`${label(r.period)}: ${series.map((s) => `${s.name} ${money(r[s.key])}`).join(", ")}`}>
                        {series.map((s) => (
                            <span key={s.key} className={`${s.color} flex-1 max-w-6 rounded-t-sm`} style={{ height: `${r[s.key] > 0 ? Math.max(2, (r[s.key] / max) * 100) : 0}%` }} />
                        ))}
                    </div>
                ))}
            </div>
            <div className="flex gap-px sm:gap-1 text-xs opacity-70">
                {rows.map((r, i) => (
                    <span key={r.period} className="flex-1 min-w-0 whitespace-nowrap flex justify-center">
                        {(rows.length - 1 - i) % every === 0 ? label(r.period) : ""}
                    </span>
                ))}
            </div>
            <figcaption className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                {series.map((s) => (
                    <span key={s.key} className="flex items-center gap-2">
                        <span className={`${s.color} w-3 h-3 rounded-sm`} /> {s.name}: <b>{money(rows.reduce((t, r) => t + r[s.key], 0))}</b>
                    </span>
                ))}
            </figcaption>
        </figure>
    );
};

// A name, a number and a bar showing its size next to the biggest one
const Bars = ({ rows, format, sub }) => {
    const max = Math.max(1, ...rows.map((r) => r.value));
    return (
        <ul className="grid gap-2">
            {rows.map((r, i) => (
                <li key={`${r.name}-${i}`} className="grid gap-1">
                    <div className="flex justify-between gap-3 text-sm">
                        <span className="min-w-0 truncate" title={r.name}>{r.name}</span>
                        <b className="shrink-0">{format(r.value)}{sub && <span className="font-normal opacity-60"> {sub(r)}</span>}</b>
                    </div>
                    <span className="block h-2 rounded-full bg-base-200">
                        <span className="block h-2 rounded-full bg-primary" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
                    </span>
                </li>
            ))}
        </ul>
    );
};

const Lines = ({ rows }) => (
    <ul className="divide-y divide-base-300">
        {rows.map((r) => (
            <li key={r.key}>
                <Link to={r.to} className="flex justify-between gap-3 py-2 text-sm hover:bg-base-200">
                    <span className="min-w-0 truncate"><b>{r.title}</b> <span className="opacity-60">{r.note}</span></span>
                    <b className={`shrink-0 ${r.tone || ""}`}>{r.value}</b>
                </Link>
            </li>
        ))}
    </ul>
);

const Body = ({ id, rows }) => {
    if (!rows.length) return <Empty />;
    if (id === "salesTrend") {
        if (!rows.some((r) => r.sales > 0)) return <Empty text="No sales in these days." />;
        return <Columns rows={rows} label={dayLabel} every={Math.ceil(rows.length / 6)} series={[{ key: "sales", name: "Net sales", color: "bg-primary" }]} />;
    }
    if (id === "salesExpense") {
        return <Columns rows={rows} label={monthLabel} series={[{ key: "sales", name: "Sales", color: "bg-success" }, { key: "expenses", name: "Expenses", color: "bg-error" }]} />;
    }
    if (id === "topBooks") return <Bars rows={rows} format={count} sub={(r) => `copies, ${money(r.amount)}`} />;
    if (id === "salesSource") return <Bars rows={rows.map((r) => ({ ...r, name: SOURCES[r.name] || r.name }))} format={money} sub={(r) => `(${r.invoices})`} />;
    if (id === "expenseMix" || id === "topDues") return <Bars rows={rows} format={money} />;
    if (id === "lowStockList") {
        return <Lines rows={rows.map((r, i) => ({ key: i, to: "/admin/stock", title: r.name, note: `reorder at ${r.reorderLevel}`, value: `${count(r.value)} left`, tone: "text-error" }))} />;
    }
    if (id === "recentInvoices") {
        return <Lines rows={rows.map((r) => ({ key: r.number, to: `/admin/invoices/${r.number}`, title: r.number, note: r.name, value: money(r.value), tone: r.due > 0 ? "text-error" : "" }))} />;
    }
    return <Lines rows={rows.map((r) => ({ key: r.number, to: `/admin/orders/${r.id}`, title: r.number, note: date(r.date), value: money(r.value) }))} />;
};

// rows === undefined means the data is still on its way
const ChartWidget = ({ id, title, link, rows, failed }) => (
    <section className="bg-base-100 rounded-2xl shadow p-4 grid content-start gap-3 min-w-0 h-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>{title}</h3>
            <Link to={link} className="text-sm link link-primary">Open</Link>
        </div>
        {rows ? <Body id={id} rows={rows} /> : failed ? <Empty text="Could not load this. Try again in a moment." /> : <div className="skeleton h-40 w-full" />}
    </section>
);

export default ChartWidget;
