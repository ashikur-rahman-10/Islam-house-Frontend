import { describe, it, expect, beforeEach } from "vitest";
import { tr } from "../src/Providers/LangProvider";
import BN_NEW from "../src/i18n/bnNew";

describe("Bangla for POS, expenses, suppliers and permissions", () => {
    beforeEach(() => localStorage.setItem("ihp-lang", "bn"));

    it("translates plain texts", () => {
        expect(tr("Add vendor payment")).toBe("ভেন্ডর পেমেন্ট যোগ করুন");
        expect(tr("Edit invoices (time limit is chosen per person)")).toContain("ইনভয়েস এডিট");
        expect(tr("Suppliers & vendor payments")).toBe("সাপ্লায়ার ও ভেন্ডর পেমেন্ট");
    });
    it("translates texts that carry a name, number or amount", () => {
        expect(tr("Invoice INV-26-001 created")).toBe("ইনভয়েস INV-26-001 তৈরি হয়েছে");
        expect(tr("Dashboard: what can Rahim see?")).toContain("Rahim");
        expect(tr("Void EXP-26-003?")).toBe("EXP-26-003 বাতিল করবেন?");
        expect(tr("Settle full due (৳ 500.00)")).toContain("পুরো বাকি পরিশোধ");
        expect(tr("1. Add book")).toBe("১. বই যোগ করুন");
        expect(tr("Add another book (F2)")).toBe("আরেকটি বই যোগ করুন (F2)");
    });
    it("leaves English alone when English is on", () => {
        localStorage.setItem("ihp-lang", "en");
        expect(tr("Add vendor payment")).toBe("Add vendor payment");
    });
    it("has no empty or duplicated-looking entries", () => {
        for (const [k, v] of Object.entries(BN_NEW)) {
            expect(k.trim()).toBe(k);
            expect(v.trim().length).toBeGreaterThan(0);
        }
    });
});
