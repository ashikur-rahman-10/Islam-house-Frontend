import { describe, it, expect } from "vitest";
import { badgeText } from "../src/Components/Ui";

describe("status badge text", () => {
    it("never shows an underscore", () => {
        for (const k of ["out_of_stock", "in_stock", "low_stock", "pending_approval", "placed", "partial"]) expect(badgeText(k)).not.toContain("_");
    });
    it("reads naturally", () => {
        expect(badgeText("out_of_stock")).toBe("Out of stock");
        expect(badgeText("pending_approval")).toBe("Pending approval");
        expect(badgeText("shipped")).toBe("Shipped");
    });
});
