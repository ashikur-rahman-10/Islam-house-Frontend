import React from "react";
import { periodRange } from "../utils/period";
import { today } from "../utils/format";

const MODES = [["month", "This month"], ["last", "Last month"], ["pick", "Pick a month"], ["year", "This year"], ["all", "All time"]];

// value: { mode, month }   onChange(value)  -> the page asks periodRange(mode, ...) for the dates
const PeriodPicker = ({ value, onChange }) => (
    <div className="flex flex-wrap items-center gap-2 no-print">
        <div className="flex flex-wrap gap-1.5 min-w-0" role="group" aria-label="Period">
            {MODES.map(([k, label]) => (
                <button key={k} type="button" className={`btn btn-sm ${value.mode === k ? "btn-primary" : ""}`} aria-pressed={value.mode === k} onClick={() => onChange({ ...value, mode: k })}>{label}</button>
            ))}
        </div>
        {value.mode === "pick" && (
            <input type="month" className="input input-bordered input-sm" aria-label="Month" value={value.month} max={today().slice(0, 7)} onChange={(e) => e.target.value && onChange({ ...value, month: e.target.value })} />
        )}
    </div>
);

export const rangeOf = (value) => periodRange(value.mode, { month: value.month }, today());
export const DEFAULT_PERIOD = { mode: "month", month: today().slice(0, 7) };
export default PeriodPicker;
