import { describe, it, expect, beforeEach } from "vitest";
import { addRecent, getConsent, getRecent, setConsent } from "../src/utils/consent";

const wipe = () => document.cookie.split("; ").forEach((c) => { const n = c.split("=")[0]; if (n) document.cookie = `${n}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`; });

describe("cookie consent and recently viewed", () => {
    beforeEach(wipe);
    it("stores nothing before the visitor agrees", () => {
        addRecent("a");
        expect(getConsent()).toBe(null);
        expect(getRecent()).toEqual([]);
    });
    it("keeps the newest 6 without duplicates after consent", () => {
        setConsent("all");
        ["a", "b", "c", "d", "e", "f", "g", "a"].forEach(addRecent);
        expect(getRecent()).toEqual(["a", "g", "f", "e", "d", "c"]);
    });
    it("deletes optional cookies when the visitor chooses necessary only", () => {
        setConsent("all");
        addRecent("a");
        setConsent("necessary");
        expect(getRecent()).toEqual([]);
        expect(document.cookie).not.toContain("ihp_recent");
    });
});
