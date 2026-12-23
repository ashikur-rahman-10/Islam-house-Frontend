import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    FaBalanceScale, FaBook, FaBoxes, FaCashRegister, FaChartLine, FaCoins, FaExchangeAlt, FaExclamationTriangle, FaFileInvoiceDollar,
    FaReceipt, FaShoppingBag, FaTruck, FaUndoAlt, FaUsers, FaCheck, FaPlus, FaSlidersH,
} from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { ErrorBox, Page, Spinner, act, useDocTitle } from "../../Components/Ui";
import { money, today } from "../../utils/format";
import ChartWidget from "../../Components/Dashboard/ChartWidget";
import WidgetControls from "../../Components/Dashboard/WidgetControls";
import { CHARTS, DEFAULT_BOARD } from "../../Components/Dashboard/widgets";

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

// One card: coloured icon on the left, name and number on the right. Click it for the summary.
const Card = ({ c, onOpen, daily, isToday }) => {
    const [Icon, bg] = LOOK[c.id] || [FaBook, "bg-slate-500"];
    const label = daily && !isToday ? c.label.replace("Today's ", "").replace(/^./, (x) => x.toUpperCase()) : c.label;
    return (
        <button type="button" onClick={() => onOpen(c)} aria-haspopup="dialog" className="dash-card group w-full text-left bg-base-100 rounded-2xl shadow hover:shadow-lg hover:-translate-y-0.5 transition p-4 flex items-center gap-4 min-w-0">
            <span className={`${bg} text-white rounded-xl w-14 h-14 grid place-items-center shrink-0 shadow-md`}><Icon className="text-2xl" /></span>
            <span className="flex-1 min-w-0 text-right">
                <span className="block font-semibold text-base-content/80 break-words">{label}</span>
                <span className={`block text-2xl font-extrabold break-words ${TONE[c.tone] || ""}`}>{show(c.value, c.kind)}</span>
                {c.hint ? <span className="block text-sm opacity-70 break-words">{c.hint}</span> : null}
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
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [date, setDate] = useState(today());
    const [days, setDays] = useState(30);
    const [open, setOpen] = useState(null);
    const [draft, setDraft] = useState(null); // the board while it is being customised
    const allowed = can(...WIDGET_PERMS);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["dashboard-summary", date],
        queryFn: () => api.get("/reports/dashboard-summary", { params: { date } }).then((r) => r.data),
        placeholderData: (prev) => prev,
        enabled: allowed,
    });
    const boardQ = useQuery({
        queryKey: ["dashboard-board"],
        queryFn: () => api.get("/reports/dashboard-board").then((r) => r.data),
        enabled: allowed,
        retry: 1,
    });

    // everything this person may put on the board
    const cards = data ? [...data.overall.map((c) => ({ ...c, group: "overall" })), ...data.daily.map((c) => ({ ...c, group: "daily" }))] : [];
    const byId = Object.fromEntries([
        ...cards.map((c) => [c.id, c]),
        ...(boardQ.data?.charts || []).filter((id) => CHARTS[id]).map((id) => [id, { id, ...CHARTS[id], group: "chart" }]),
    ]);
    const board = (draft || boardQ.data?.board || DEFAULT_BOARD).filter((id) => byId[id]);
    const chartIds = board.filter((id) => byId[id].group === "chart");

    const chartsQ = useQuery({
        queryKey: ["dashboard-charts", chartIds.join(","), days],
        queryFn: () => api.get("/reports/dashboard-charts", { params: { ids: chartIds.join(","), days } }).then((r) => r.data),
        placeholderData: (prev) => prev,
        enabled: allowed && chartIds.length > 0,
    });

    if (!allowed) return <Page title="Dashboard"><p className="opacity-70">Welcome. Use the menu to open the screens you have access to.</p></Page>;
    if (isLoading || boardQ.isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;
    const isToday = date === data.today;
    const editing = draft !== null;
    const hidden = Object.values(byId).filter((w) => !board.includes(w.id));

    const save = async (next) => {
        const saved = await act(() => api.put("/reports/dashboard-board", { board: next }).then((r) => r.data), "Dashboard saved");
        if (!saved) return;
        qc.setQueryData(["dashboard-board"], (old) => ({ ...old, board: saved.board }));
        setDraft(null);
    };
    // swaps a widget with its neighbour inside the same section
    const move = (id, step) => {
        const peers = board.filter((x) => byId[x].group === byId[id].group);
        const other = peers[peers.indexOf(id) + step];
        if (other) setDraft(board.map((x) => (x === id ? other : x === other ? id : x)));
    };

    const section = (group, className) => {
        const ids = board.filter((id) => byId[id].group === group);
        return (
            <div className={className}>
                {ids.map((id, i) => {
                    const w = byId[id];
                    return (
                        <div key={id} className={`grid content-start gap-2 min-w-0 ${editing ? "rounded-2xl border-2 border-dashed border-primary p-2" : ""}`}>
                            {group === "chart"
                                ? <ChartWidget id={id} title={w.period ? `${w.label} (last ${days} days)` : w.label} link={w.link} rows={chartsQ.data?.data?.[id]} failed={chartsQ.isError} />
                                : <Card c={w} onOpen={setOpen} daily={group === "daily"} isToday={isToday} />}
                            {editing && (
                                <WidgetControls
                                    label={w.label} first={i === 0} last={i === ids.length - 1}
                                    onUp={() => move(id, -1)} onDown={() => move(id, 1)} onRemove={() => setDraft(board.filter((x) => x !== id))}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
        );
    };
    const has = (group) => board.some((id) => byId[id].group === group);

    return (
        <Page
            title="Dashboard"
            actions={editing ? (
                <>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => save(board)}><FaCheck /> Save</button>
                    <button type="button" className="btn btn-sm" onClick={() => setDraft(null)}>Cancel</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => save(null)}>Reset to default</button>
                </>
            ) : (
                <button type="button" className="btn btn-sm" onClick={() => setDraft(board)}><FaSlidersH /> Customize</button>
            )}
        >
            {editing && (
                <section className="bg-base-100 rounded-box p-4 grid gap-2">
                    <h2>Add widgets</h2>
                    {hidden.length === 0 && <p className="text-sm opacity-60">Everything is already on your dashboard.</p>}
                    <div className="flex flex-wrap gap-2">
                        {hidden.map((w) => (
                            <button key={w.id} type="button" className="btn btn-sm btn-outline h-auto py-1" onClick={() => setDraft([...board, w.id])}>
                                <FaPlus /> {w.label}
                            </button>
                        ))}
                    </div>
                </section>
            )}

            {board.length === 0 && !editing && <p className="opacity-70">Your dashboard is empty. Press Customize to add widgets.</p>}

            {has("overall") && section("overall", "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4")}

            {has("daily") && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
                        <h2 className="text-xl font-extrabold text-primary">{isToday ? "Daily Report" : "Report of a day"}</h2>
                        <div className="flex items-center gap-2">
                            {!isToday && <button type="button" className="btn btn-sm" onClick={() => setDate(data.today)}>Today</button>}
                            <input type="date" aria-label="Report date" className="input input-bordered input-sm" max={data.today} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
                        </div>
                    </div>
                    {section("daily", "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4")}
                </>
            )}

            {has("chart") && (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-3 mt-2">
                        <h2 className="text-xl font-extrabold text-primary">Charts and lists</h2>
                        {chartIds.some((id) => byId[id].period) && (
                            <select className="select select-bordered select-sm w-auto" aria-label="Chart period" value={days} onChange={(e) => setDays(Number(e.target.value))}>
                                {[7, 30, 90].map((n) => <option key={n} value={n}>Last {n} days</option>)}
                            </select>
                        )}
                    </div>
                    {section("chart", "grid grid-cols-1 lg:grid-cols-2 gap-4")}
                </>
            )}
            {open && <SummaryModal c={open} isToday={isToday} onClose={() => setOpen(null)} />}
        </Page>
    );
};

export default Dashboard;
