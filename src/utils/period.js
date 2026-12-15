// Date ranges for the dashboard and reports. All dates are plain "YYYY-MM-DD" text in Bangladesh time.
const pad = (n) => String(n).padStart(2, "0");
const lastDay = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(); // m = 1..12
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthName = (m) => MONTHS[m - 1];

/**
 * mode: "month" (this month so far, the default), "last" (last month), "pick" (a month, option.month = "YYYY-MM"),
 *       "year" (a year, option.year, or this year so far), "all" (everything up to today)
 * today: "YYYY-MM-DD" (passed in so it can be tested)
 */
export function periodRange(mode, option = {}, today) {
    const [ty, tm] = today.split("-").map(Number);
    const monthRange = (y, m) => {
        const from = `${y}-${pad(m)}-01`;
        const full = `${y}-${pad(m)}-${pad(lastDay(y, m))}`;
        return { from, to: full > today ? today : full };
    };
    if (mode === "last") {
        const y = tm === 1 ? ty - 1 : ty; const m = tm === 1 ? 12 : tm - 1;
        return { ...monthRange(y, m), label: `${monthName(m)} ${y}` };
    }
    if (mode === "pick" && /^\d{4}-\d{2}$/.test(option.month || "")) {
        const [y, m] = option.month.split("-").map(Number);
        return { ...monthRange(y, m), label: `${monthName(m)} ${y}` };
    }
    if (mode === "year") {
        const y = Number(option.year) || ty;
        const full = `${y}-12-31`;
        return { from: `${y}-01-01`, to: full > today ? today : full, label: y === ty ? `${y} so far` : String(y) };
    }
    if (mode === "all") return { from: "2000-01-01", to: today, label: "All time" };
    return { ...monthRange(ty, tm), label: "This month" };
}

/** 12 months for the year chart, with 0 for months that had no activity. rows: [{ period: "2026-03", ...}] */
export function fillMonths(year, rows, key) {
    const by = new Map(rows.map((r) => [r.period, r[key]]));
    return Array.from({ length: 12 }, (_, i) => ({ month: i + 1, label: MONTHS[i].slice(0, 3), value: Number(by.get(`${year}-${pad(i + 1)}`)) || 0 }));
}
