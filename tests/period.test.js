import { describe, it, expect } from "vitest";
import { periodRange, fillMonths } from "../src/utils/period";

describe("period ranges", () => {
    it("this month is the default: first of the month up to today", () => {
        expect(periodRange("month", {}, "2026-11-04")).toEqual({ from: "2026-11-01", to: "2026-11-04", label: "This month" });
    });
    it("last month, including January", () => {
        expect(periodRange("last", {}, "2026-11-04")).toEqual({ from: "2026-10-01", to: "2026-10-31", label: "October 2026" });
        expect(periodRange("last", {}, "2026-01-15")).toEqual({ from: "2025-12-01", to: "2025-12-31", label: "December 2025" });
    });
    it("a picked month is whole when over, and stops at today when it is the current month", () => {
        expect(periodRange("pick", { month: "2026-02" }, "2026-11-04")).toEqual({ from: "2026-02-01", to: "2026-02-28", label: "February 2026" });
        expect(periodRange("pick", { month: "2024-02" }, "2026-11-04").to).toBe("2024-02-29"); // leap year
        expect(periodRange("pick", { month: "2026-11" }, "2026-11-04").to).toBe("2026-11-04");
    });
    it("years and all time", () => {
        expect(periodRange("year", { year: 2025 }, "2026-11-04")).toEqual({ from: "2025-01-01", to: "2025-12-31", label: "2025" });
        expect(periodRange("year", {}, "2026-11-04")).toEqual({ from: "2026-01-01", to: "2026-11-04", label: "2026 so far" });
        expect(periodRange("all", {}, "2026-11-04")).toEqual({ from: "2000-01-01", to: "2026-11-04", label: "All time" });
    });
    it("a bad picked month falls back to this month", () => {
        expect(periodRange("pick", { month: "nonsense" }, "2026-11-04").label).toBe("This month");
    });
});

describe("year chart rows", () => {
    it("always gives 12 months, zero where nothing happened, and keeps losses negative", () => {
        const rows = fillMonths(2026, [{ period: "2026-03", operatingProfit: 500 }, { period: "2026-05", operatingProfit: -120.5 }], "operatingProfit");
        expect(rows).toHaveLength(12);
        expect(rows[2]).toEqual({ month: 3, label: "Mar", value: 500 });
        expect(rows[4].value).toBe(-120.5);
        expect(rows[0].value).toBe(0);
    });
});
