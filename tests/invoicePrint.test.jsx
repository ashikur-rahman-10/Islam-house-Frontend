import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { takaInWords } from "../src/utils/numberToWords";

vi.mock("../src/api/posApi", () => ({ qrToken: vi.fn().mockResolvedValue("tok") }));
vi.mock("jsbarcode", () => ({ default: vi.fn() }));
vi.mock("qrcode", () => ({ default: { toDataURL: vi.fn().mockResolvedValue("data:image/png;base64,AAAA") } }));

import { InvoicePrint } from "../src/Components/InvoicePrint";

describe("amount in words", () => {
    it("matches the paper invoice", () => {
        expect(takaInWords(4800)).toBe("Four Thousand Eight Hundred Tk Only");
        expect(takaInWords(0)).toBe("Zero Tk Only");
        expect(takaInWords(125000)).toBe("One Lakh Twenty Five Thousand Tk Only");
        expect(takaInWords(1250.5)).toBe("One Thousand Two Hundred Fifty Tk and Fifty Paisa Only");
    });
});

describe("printed invoice", () => {
    const data = {
        invoice: {
            _id: "1", invoiceNumber: "5643", finalizedAt: "2026-12-15T13:33:00Z", customerSnapshot: { name: "Refine Publication", phone: "01729649742", address: "Banglabazar Dhaka" },
            items: [{ titleSnapshot: "Shobde Shobde", quantity: 40, unitPrice: 325, mrpSnapshot: 325, discountAmount: 8190, lineTotal: 4810 }],
            subtotal: 13000, discountTotal: 8190, shippingFee: 0, grandTotal: 4810, paidAmount: 4800, refundedAmount: 0, returnedAmount: 0, dueAmount: 10,
        },
        customerCode: 25, soldBy: "islam_house",
        company: { name: "Islam House Publications", address: "34 Northbrook Hall Road", phone: "01722901888" },
        invoiceSettings: {},
        payments: [{ _id: "p1", paymentNumber: "PAY-2026-000001", paymentType: "collection", amount: 4800, accountName: "Cash", method: "cash", verificationStatus: "verified", receivedAt: "2026-12-15T13:33:00Z" }],
    };

    it("shows every block of the sample, with MRP, discount % and the QR", async () => {
        render(<InvoicePrint data={data} api={{}} />);
        expect(screen.getByText("Customer code:")).toBeTruthy();
        expect(screen.getByText(/Sold by: islam_house/)).toBeTruthy();
        expect(screen.getByText("Invoice no.")).toBeTruthy();
        expect(screen.getByText("5643")).toBeTruthy();
        expect(screen.getAllByText("13,000").length).toBe(2);      // MRP total + selling price
        expect(screen.getByText(/63\.0?%|63%/)).toBeTruthy();       // (325 - 120.25) / 325 = 63%
        expect(screen.getByText(/Four Thousand Eight Hundred Ten Tk Only/)).toBeTruthy();
        expect(screen.getByText("Payment records")).toBeTruthy();
        expect(screen.getByText("PAY-2026-000001")).toBeTruthy();
        expect(screen.getByText("Cash")).toBeTruthy();
        expect(await screen.findByAltText("Scan to verify this invoice")).toBeTruthy();
    });

    it("prints the shop name in English, Bangla or both, and a discount column", () => {
        const withNames = { ...data, company: { ...data.company, nameBn: "ইসলাম হাউজ পাবলিকেশন" } };
        const { unmount } = render(<InvoicePrint data={{ ...withNames, invoiceSettings: { shopNameLanguage: "bn" } }} api={{}} />);
        expect(screen.getByText("ইসলাম হাউজ পাবলিকেশন")).toBeTruthy();
        expect(screen.queryByText("Islam House Publications")).toBeNull();
        expect(screen.getByText("Discount")).toBeTruthy();
        unmount();
        render(<InvoicePrint data={{ ...withNames, invoiceSettings: { shopNameLanguage: "both" } }} api={{}} />);
        expect(screen.getByText("ইসলাম হাউজ পাবলিকেশন")).toBeTruthy();
        expect(screen.getByText("Islam House Publications")).toBeTruthy();
    });
});
