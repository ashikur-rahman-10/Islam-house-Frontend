import { describe, it, expect } from "vitest";
import { isMoney, toneOf } from "../src/utils/reportFormat";
import { money } from "../src/utils/format";

// every numeric field the reports can return, split by how it must be shown
const MONEY = ["gross", "grossSales", "discounts", "salesReturns", "netSales", "invoiced", "shippingCharged", "shipping", "billed", "collected", "due", "dueAmount",
    "cogs", "soldCost", "costRestored", "grossProfit", "operatingProfit", "operatingExpenses", "ownerWithdrawals", "profitAfterWithdrawals", "collections", "dueCollected",
    "refunds", "reversals", "netCollections", "pendingVerificationAmount", "customerDue", "supplierOutstanding", "totalDue", "purchased", "paid", "outstanding",
    "balance", "totalIn", "totalOut", "stockValue", "stockValueAtCost", "retailValue", "avgUnitCost", "valueAtCost", "slowMovingStockValue", "expiredValueAtCost", "sellingPrice", "purchases", "amount", "total", "discountTotal", "discount"];
const PLAIN = ["invoices", "customersWithDue", "pendingVerificationCount", "unitsOnHand", "titles", "lowStockTitles", "lowStockCount", "onHand", "reserved", "available", "activeBatches",
    "ageDays", "oldestDays", "daysSinceLastSale", "daysLeft", "unitsSold", "qty", "quantity", "count", "entries", "grossMarginPct", "marginPct"];

describe("report number formatting", () => {
    it.each(MONEY)("%s is shown as money", (k) => expect(isMoney(k)).toBe(true));
    it.each(PLAIN)("%s is shown as a plain number", (k) => expect(isMoney(k)).toBe(false));
});

describe("colours: profit green, loss and due red", () => {
    it("profit", () => {
        expect(toneOf("grossProfit", 500)).toBe("good");
        expect(toneOf("operatingProfit", -20)).toBe("bad");
        expect(toneOf("profitAfterWithdrawals", 0)).toBe("");
        expect(toneOf("grossMarginPct", 12)).toBe("good");
    });
    it("due and outstanding are red while something is owed", () => {
        for (const k of ["due", "dueNow", "customerDue", "supplierOutstanding", "totalDue", "dueAmount"]) expect(toneOf(k, 10)).toBe("bad");
        expect(toneOf("due", 0)).toBe("");
        expect(toneOf("dueCollected", 500)).toBe(""); // money received, not money owed
    });
    it("other negative money is red, positive plain", () => {
        expect(toneOf("netSales", -5)).toBe("bad");
        expect(toneOf("netSales", 5)).toBe("");
        expect(toneOf("invoices", -1)).toBe("");
    });
});

describe("money()", () => {
    it("shows paisa, grouping, and a minus in front", () => {
        expect(money(1234.5)).toBe("৳1,234.50");
        expect(money(-1200)).toBe("-৳1,200.00");
        expect(money(0.1 + 0.2)).toBe("৳0.30");
    });
    it("never shows -0.00", () => {
        expect(money(-0.0000001)).toBe("৳0.00");
        expect(money(undefined)).toBe("৳0.00");
    });
});
