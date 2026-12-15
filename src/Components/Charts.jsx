import React from "react";
import { money } from "../utils/format";

const short = (n) => {
    const a = Math.abs(n);
    const t = a >= 1e7 ? `${(a / 1e7).toFixed(1)}Cr` : a >= 1e5 ? `${(a / 1e5).toFixed(1)}L` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}k` : String(Math.round(a));
    return `${n < 0 ? "-" : ""}${t}`;
};

// Profit above the line in green, loss below it in red. rows: [{ label: "Jan", value: 1200 }, ...]
export const MonthlyProfitChart = ({ rows, title = "Profit and loss by month" }) => {
    const W = 360; const H = 210; const padL = 8; const padR = 8; const padT = 22; const padB = 26;
    const max = Math.max(0, ...rows.map((r) => r.value)); const min = Math.min(0, ...rows.map((r) => r.value));
    const span = max - min || 1;
    const y = (v) => padT + ((max - v) / span) * (H - padT - padB);
    const zero = y(0);
    const slot = (W - padL - padR) / rows.length; const bar = slot * 0.62;
    const total = rows.reduce((s, r) => s + r.value, 0);
    return (
        <figure className="w-full">
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. Total ${money(total)}.`} className="w-full h-auto">
                <line x1={padL} x2={W - padR} y1={zero} y2={zero} stroke="currentColor" strokeOpacity="0.35" />
                {rows.map((r, i) => {
                    const x = padL + i * slot + (slot - bar) / 2;
                    const top = r.value >= 0 ? y(r.value) : zero;
                    const h = Math.max(r.value === 0 ? 0 : 1.5, Math.abs(y(r.value) - zero));
                    const fill = r.value >= 0 ? "var(--color-success)" : "var(--color-error)";
                    const ly = r.value >= 0 ? top - 3 : top + h + 9;
                    return (
                        <g key={r.label}>
                            <rect x={x} y={top} width={bar} height={h} rx="2" fill={fill}><title>{`${r.label}: ${money(r.value)}`}</title></rect>
                            {r.value !== 0 && <text x={x + bar / 2} y={ly} textAnchor="middle" fontSize="7.5" fill="currentColor" fillOpacity="0.8">{short(r.value)}</text>}
                            <text x={x + bar / 2} y={H - 9} textAnchor="middle" fontSize="8" fill="currentColor" fillOpacity="0.7">{r.label}</text>
                        </g>
                    );
                })}
            </svg>
            <figcaption className="sr-only">
                <table><tbody>{rows.map((r) => <tr key={r.label}><td>{r.label}</td><td>{money(r.value)}</td></tr>)}</tbody></table>
            </figcaption>
        </figure>
    );
};

const COLORS = ["var(--color-primary)", "var(--color-error)", "var(--color-info)", "var(--color-warning)", "var(--color-success)"]; // neighbours are always easy to tell apart

// slices: [{ name, value }]. A pie with a legend that shows the number and the percent.
export const PieChart = ({ slices, unit = "", title = "Share" }) => {
    const total = slices.reduce((s, x) => s + x.value, 0);
    if (!total) return <p className="text-sm opacity-60">Nothing to show for these dates yet.</p>;
    const R = 80; const C = 100;
    let angle = -Math.PI / 2;
    const pt = (a) => [C + R * Math.cos(a), C + R * Math.sin(a)];
    const live = slices.filter((s) => s.value > 0);
    return (
        <figure className="grid sm:grid-cols-2 gap-3 items-center">
            <svg viewBox="0 0 200 200" role="img" aria-label={`${title}: ${slices.map((s) => `${s.name} ${s.value}`).join(", ")}`} className="w-full max-w-[220px] mx-auto h-auto">
                {live.length === 1 ? (
                    <circle cx={C} cy={C} r={R} fill={COLORS[slices.indexOf(live[0]) % COLORS.length]}><title>{`${live[0].name}: ${live[0].value}`}</title></circle>
                ) : live.map((s) => {
                    const a0 = angle; const a1 = angle + (s.value / total) * Math.PI * 2; angle = a1;
                    const [x0, y0] = pt(a0); const [x1, y1] = pt(a1);
                    return <path key={s.name} d={`M${C},${C} L${x0},${y0} A${R},${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1},${y1} Z`} fill={COLORS[slices.indexOf(s) % COLORS.length]} stroke="var(--color-base-100)" strokeWidth="1.5"><title>{`${s.name}: ${s.value}`}</title></path>;
                })}
            </svg>
            <ul className="grid gap-2 text-sm">
                {slices.map((s, i) => (
                    <li key={s.name} className="flex items-center gap-2">
                        <span className="inline-block w-3 h-3 rounded-sm shrink-0" style={{ background: COLORS[i % COLORS.length] }} aria-hidden="true" />
                        <span className="flex-1">{s.name}</span>
                        <b>{s.value.toLocaleString("en-US")}{unit}</b>
                        <span className="opacity-60 w-12 text-right">{((s.value / total) * 100).toFixed(1)}%</span>
                    </li>
                ))}
            </ul>
        </figure>
    );
};
