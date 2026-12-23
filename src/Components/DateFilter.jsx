import React from "react";
import { FaCalendarAlt } from "react-icons/fa";
import { today } from "../utils/format";
import useLang from "../Hooks/useLang";

// Dates are plain "YYYY-MM-DD" text in Bangladesh time (same as the server).
const shift = (ymd, days) => {
    const d = new Date(`${ymd}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
};

const QUICK = [
    ["today", "Today"],
    ["yesterday", "Yesterday"],
    ["week", "Last 7 days"],
    ["month", "This month"],
    ["all", "All time"],
];

export const quickRange = (key) => {
    const t = today();
    if (key === "yesterday") return { from: shift(t, -1), to: shift(t, -1) };
    if (key === "week") return { from: shift(t, -6), to: t };
    if (key === "month") return { from: `${t.slice(0, 8)}01`, to: t };
    if (key === "all") return { from: "", to: "" };
    return { from: t, to: t };
};

// value = { quick, from, to }. Every list page starts on today's data.
export const todayFilter = () => ({ quick: "today", ...quickRange("today") });
// what to send to the API: nothing for "All time"
export const dateParams = (v) => (v.from && v.to ? { from: v.from, to: v.to } : {});
export const dateLabel = (v) => (!v.from || !v.to ? "All time" : v.from === v.to ? v.from.split("-").reverse().join("/") : `${v.from.split("-").reverse().join("/")} – ${v.to.split("-").reverse().join("/")}`);

const DateFilter = ({ value, onChange, children }) => {
    const { t } = useLang();
    const pickQuick = (key) => onChange({ quick: key, ...quickRange(key) });
    // one date alone = that single day; two dates = a range
    const changeDate = (field, v) => {
        const next = { ...value, [field]: v };
        if (next.from && !next.to) next.to = next.from;
        if (next.to && !next.from) next.from = next.to;
        if (next.from && next.to && next.to < next.from) {
            if (field === "from") next.to = next.from;
            else next.from = next.to;
        }
        onChange({ ...next, quick: "custom" });
    };
    return (
        <div className="bg-base-100 rounded-box shadow p-4 space-y-3 border-l-4 border-primary no-print">
            <div className="flex flex-wrap items-center gap-2">
                <FaCalendarAlt className="text-primary" />
                <span className="font-bold">{t("Date filter")}:</span>
                <div className="flex flex-wrap gap-1.5 min-w-0" role="group" aria-label={t("Quick date")}>
                    {QUICK.map(([k, l]) => (
                        <button key={k} type="button" aria-pressed={value.quick === k} className={`btn btn-sm ${value.quick === k ? "btn-primary" : ""}`} onClick={() => pickQuick(k)}>{t(l)}</button>
                    ))}
                </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col">
                    <span className="label-text text-sm mb-1">{t("From")}</span>
                    <input type="date" className="input input-bordered input-sm" max={today()} value={value.from} onChange={(e) => changeDate("from", e.target.value)} />
                </label>
                <label className="flex flex-col">
                    <span className="label-text text-sm mb-1">{t("To")}</span>
                    <input type="date" className="input input-bordered input-sm" max={today()} value={value.to} onChange={(e) => changeDate("to", e.target.value)} />
                </label>
                {children}
            </div>
        </div>
    );
};

export default DateFilter;
