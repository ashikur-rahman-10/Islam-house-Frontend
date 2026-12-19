import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const data = vi.hoisted(() => ({
    summary: { netSales: 100000, deliveryIncome: 2000, cogs: 60000, grossProfit: 42000, expenses: 12000, profit: 30000, ownerWithdrawals: 5000, profitAfterWithdrawals: 25000, cashIn: 90000, cashOutExpenses: 12000, cashOutVendors: 20000, cashOutWithdrawals: 5000, cashChange: 53000, stockValue: 400000, customerDue: 80000, owedToSuppliers: 30000, supplierAdvance: 1000, productionSpent: 15000, previousSales: 5000 },
    tables: { expensesByCategory: [{ category: "Rent", count: 1, amount: 12000 }], salesBySource: [{ source: "shop", invoices: 3, amount: 100000 }], productionByCategory: [{ category: "paper", amount: 15000 }], previousMonths: [{ month: "2025-10", amount: 5000 }] },
    notes: ["INCLUDED: invoice prices after discounts and returns; cost of books sold = the real FIFO batch cost of the copies sold; all posted running expenses."],
}));
vi.mock("../src/Hooks/useAxiosSecure", () => ({ default: () => ({}) }));
vi.mock("../src/api/reportsApi", () => ({ report: vi.fn().mockResolvedValue(data), downloadReport: vi.fn() }));

import LangProvider from "../src/Providers/LangProvider";
import Statement from "../src/Pages/Accounting/Statement";

describe("Income and expense page in Bangla", () => {
    beforeEach(() => { localStorage.setItem("ihp-lang", "bn"); window.__bnMissing = new Set(); });

    it("translates every fixed text on the page", async () => {
        render(
            <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
                <LangProvider><MemoryRouter><div className="admin-area"><Statement /></div></MemoryRouter></LangProvider>
            </QueryClientProvider>,
        );
        expect(await screen.findByText("১. আমরা কি লাভ করেছি?")).toBeTruthy();
        await waitFor(() => expect(screen.getByText("আয় ও ব্যয়")).toBeTruthy());
        expect(screen.getAllByText("মালিক তুলে নিয়েছেন").length).toBeGreaterThan(0);
        expect(screen.getAllByText("সরবরাহকারী ও কারখানাকে দেওয়া").length).toBe(1);
        const left = [...window.__bnMissing].filter((t) => !/^(Rent|2025-10|INCLUDED)/.test(t));
        expect(left).toEqual([]);
    });
});
