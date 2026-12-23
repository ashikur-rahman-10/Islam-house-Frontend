import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { today } from "../src/utils/format";

const payload = {
    date: today(), today: today(), // the page compares its own "today" with the server's, so the test uses the real one
    overall: [
        { id: "customerDue", label: "Customer due", value: 1933345.51, kind: "money", tone: "bad", hint: "40 customers", summary: { rows: [{ label: "Total customer due", value: 1933345.51, kind: "money" }], table: { title: "Highest due", columns: [["name", "Customer"], ["due", "Due", "money"]], rows: [{ name: "Rahim", due: 52000 }] }, link: "/admin/dues" } },
        { id: "lowStock", label: "Low stock item", value: 3, kind: "count", summary: { rows: [{ label: "Books at or below reorder level", value: 3, kind: "count" }] } },
    ],
    daily: [
        { id: "sold", label: "Today's sold products", value: 12, kind: "count", summary: { rows: [{ label: "Copies sold", value: 12, kind: "count" }] } },
        { id: "closingCash", label: "Today's closing cash amount", value: 870830.45, kind: "money", summary: { rows: [{ label: "Main Cash", value: 870830.45, kind: "money" }], note: "Cash accounts only." } },
    ],
};
const answers = {
    "/reports/dashboard-summary": payload,
    "/reports/dashboard-board": { board: null, charts: ["topBooks"] },
    "/reports/dashboard-charts": { days: 30, data: { topBooks: [{ name: "Riyad", value: 4, amount: 2000 }] } },
};
const get = vi.fn((url) => Promise.resolve({ data: answers[url] }));
const put = vi.fn((url, body) => Promise.resolve({ data: { board: body.board } }));
const api = { get, put };
vi.mock("../src/Hooks/useAxiosSecure", () => ({ default: () => api }));
vi.mock("../src/Hooks/usePermissions", () => ({ default: () => ({ can: () => true }) }));
vi.mock("../src/Hooks/useSite", () => ({ default: () => ({ name: "Shop" }) }));

import Dashboard from "../src/Pages/Admin/Dashboard";

const mount = () => render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <MemoryRouter><Dashboard /></MemoryRouter>
    </QueryClientProvider>,
);

describe("dashboard cards", () => {
    it("shows the cards and opens a summary when one is clicked", async () => {
        mount();
        expect(await screen.findByText("Customer due")).toBeTruthy();
        expect(screen.getByText("Low stock item")).toBeTruthy();
        expect(screen.getByText("Today's sold products")).toBeTruthy();
        expect(screen.getByText("Today's closing cash amount")).toBeTruthy();
        expect(screen.getByText("Daily Report")).toBeTruthy();
        fireEvent.click(screen.getByText("Customer due"));
        expect(await screen.findByText("Total customer due")).toBeTruthy();
        expect(screen.getByText("Rahim")).toBeTruthy();
        expect(screen.getByText("Open full page →")).toBeTruthy();
        fireEvent.click(screen.getByText("Close"));
        await waitFor(() => expect(screen.queryByText("Total customer due")).toBeNull());
    });

    it("asks for another day when the date changes", async () => {
        mount();
        await screen.findByText("Daily Report");
        fireEvent.change(screen.getByLabelText("Report date"), { target: { value: "2026-12-10" } });
        await waitFor(() => expect(get).toHaveBeenCalledWith("/reports/dashboard-summary", { params: { date: "2026-12-10" } }));
    });

    it("removes a widget, adds it back and saves the board", async () => {
        mount();
        expect(await screen.findByText("Riyad")).toBeTruthy();
        fireEvent.click(screen.getByText("Customize"));
        fireEvent.click(screen.getByLabelText("Remove Low stock item"));
        expect(screen.queryByLabelText("Remove Low stock item")).toBeNull();
        fireEvent.click(screen.getByRole("button", { name: /Low stock item/ }));
        fireEvent.click(screen.getByLabelText("Remove Customer due"));
        fireEvent.click(screen.getByText("Save"));
        await waitFor(() => expect(put).toHaveBeenCalledWith("/reports/dashboard-board", { board: ["sold", "closingCash", "topBooks", "lowStock"] }));
    });
});
