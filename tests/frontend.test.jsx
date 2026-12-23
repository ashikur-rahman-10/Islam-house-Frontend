import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LoadingButton from "../src/Components/LoadingButton";
import { DataTable, act } from "../src/Components/Ui";
import { beginSaving, endSaving } from "../src/Components/SavingBar";
import CustomerPicker from "../src/Components/POS/CustomerPicker";

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock("../src/Hooks/useAxiosSecure", () => ({ default: () => api, publicApi: api }));
vi.mock("react-hot-toast", () => ({ default: { success: vi.fn(), error: vi.fn() } }));

const wrap = (ui) => render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>);
const same = [
    { _id: "1", name: "Rahim", phone: "01712-345678", primaryAddress: "Mirpur", addresses: [] },
    { _id: "2", name: "Karim", phone: "+8801712345678", primaryAddress: "Uttara", addresses: [] },
];

beforeEach(() => { api.get.mockReset(); api.post.mockReset(); });

describe("loading and saving states", () => {
    it("LoadingButton is disabled and shows its loading text while busy", () => {
        render(<LoadingButton loading loadingText="Saving…">Save</LoadingButton>);
        const b = screen.getByRole("button");
        expect(b).toBeDisabled();
        expect(b).toHaveTextContent("Saving…");
    });

    it("act(): success only after the server confirms; failure returns null; the saving flag is always cleared", async () => {
        expect(await act(async () => "ok", "Saved")).toBe("ok");
        expect(await act(async () => { throw new Error("boom"); }, "Saved")).toBeNull();
        expect(document.documentElement.classList.contains("is-saving")).toBe(false);
        beginSaving();
        expect(document.documentElement.classList.contains("is-saving")).toBe(true);
        endSaving();
        expect(document.documentElement.classList.contains("is-saving")).toBe(false);
    });
});

describe("responsive table", () => {
    it("renders a stacked card list (for phones) alongside the table, with actions kept", () => {
        render(<DataTable rows={[{ _id: "a", name: "Book A" }]} columns={[{ key: "name", label: "Name" }, { key: "x", label: "", render: () => <button>Edit</button> }]} />);
        const cards = screen.getByTestId("card-list");
        expect(cards).toHaveTextContent("Book A");
        expect(cards).toHaveTextContent("Edit");
    });
});

describe("POS customer picker", () => {
    it("shows every customer sharing a mobile number, selects none automatically, and attaches the chosen one", async () => {
        api.get.mockResolvedValue({ data: { items: same, total: 2, page: 1, pages: 1 } });
        const onChange = vi.fn();
        wrap(<CustomerPicker value={{ customer: null }} onChange={onChange} />);
        fireEvent.click(screen.getByRole("tab", { name: /registered/i }));
        fireEvent.change(screen.getByLabelText(/search customer by mobile/i), { target: { value: "017123" } });
        await waitFor(() => expect(screen.getAllByRole("button", { name: "Select" })).toHaveLength(2));
        expect(onChange).not.toHaveBeenCalled();                       // nothing auto-selected
        fireEvent.click(screen.getAllByRole("button", { name: "Select" })[1]);
        expect(onChange.mock.calls[0][0].customer._id).toBe("2");      // the second record, not the first
    });

    it("creates a customer through the API and selects it automatically", async () => {
        api.get.mockResolvedValue({ data: { items: [], total: 0, page: 1, pages: 0 } });
        api.post.mockResolvedValue({ data: { _id: "9", name: "New Person", phone: "01799999999", addresses: [] } });
        const onChange = vi.fn();
        wrap(<CustomerPicker value={{ customer: null }} onChange={onChange} />);
        fireEvent.click(screen.getByRole("tab", { name: /registered/i }));
        fireEvent.click(screen.getByRole("button", { name: /add new customer/i }));
        fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "New Person" } });
        fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "01799999999" } });
        fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Mirpur 10" } });
        fireEvent.click(screen.getByRole("button", { name: /save & select/i }));
        await waitFor(() => expect(onChange).toHaveBeenCalled());
        expect(api.post).toHaveBeenCalledWith("/customers", expect.objectContaining({ name: "New Person", phone: "01799999999" }));
        expect(onChange.mock.calls[0][0].customer._id).toBe("9");
    });

    it("keeps the form values and does not select anyone when the server rejects the new customer", async () => {
        api.get.mockResolvedValue({ data: { items: [], total: 0, page: 1, pages: 0 } });
        api.post.mockRejectedValue({ response: { data: { message: "Validation failed" } } });
        const onChange = vi.fn();
        wrap(<CustomerPicker value={{ customer: null }} onChange={onChange} />);
        fireEvent.click(screen.getByRole("tab", { name: /registered/i }));
        fireEvent.click(screen.getByRole("button", { name: /add new customer/i }));
        fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Keep Me" } });
        fireEvent.change(screen.getByLabelText("Mobile number"), { target: { value: "01711111111" } });
        fireEvent.change(screen.getByLabelText("Address"), { target: { value: "Mirpur 10" } });
        fireEvent.click(screen.getByRole("button", { name: /save & select/i }));
        await waitFor(() => expect(api.post).toHaveBeenCalled());
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByLabelText("Full name")).toHaveValue("Keep Me");
    });
});
