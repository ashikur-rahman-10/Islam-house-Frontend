import { describe, it, expect } from "vitest";
import { applyTheme } from "../src/utils/theme";

// a stand-in for document.documentElement that remembers the inline styles
const fakeEl = () => { const m = new Map(); return { m, style: { setProperty: (k, v) => m.set(k, v), removeProperty: (k) => m.delete(k) } }; };
const THEME = { primary: "#0b8043", accent: "#f2b632", radius: "soft" };

describe("switching between Light and Dark", () => {
    it("Light after Dark is exactly the same as a fresh Light (nothing dark is left behind)", () => {
        const fresh = fakeEl(); applyTheme(THEME, fresh, false);
        const switched = fakeEl();
        applyTheme(THEME, switched, false); applyTheme(THEME, switched, true); applyTheme(THEME, switched, false);
        expect([...switched.m]).toEqual([...fresh.m]);
    });
    it("Dark after Light sets the dark surfaces, and back and forth many times stays clean", () => {
        const el = fakeEl();
        for (let i = 0; i < 6; i++) applyTheme(THEME, el, i % 2 === 0);
        const fresh = fakeEl(); applyTheme(THEME, fresh, false);
        expect([...el.m]).toEqual([...fresh.m]); // ended on Light
        applyTheme(THEME, el, true);
        expect(el.m.get("--color-base-100")).toContain("#14171a");
    });
});
