import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import LangProvider from "../src/Providers/LangProvider";
import useLang from "../src/Hooks/useLang";

const Panel = () => {
    const { setLang } = useLang();
    return (
        <div className="admin-area">
            <button onClick={() => setLang("bn")}>to-bn</button>
            <button onClick={() => setLang("en")}>to-en</button>
            <h1>Selling Invoice</h1>
            <input placeholder="Search" aria-label="Search" />
            <span>Page 2 / 5</span>
            <span>Something not in the dictionary</span>
        </div>
    );
};

describe("admin language switch", () => {
    beforeEach(() => localStorage.clear());

    it("translates known text, leaves unknown text, and restores English exactly", async () => {
        render(<LangProvider><Panel /></LangProvider>);
        expect(screen.getByText("Selling Invoice")).toBeTruthy();
        await act(async () => screen.getByText("to-bn").click());
        await waitFor(() => expect(screen.getByText("বিক্রয় ইনভয়েস")).toBeTruthy());
        expect(screen.getByPlaceholderText("খুঁজুন")).toBeTruthy();
        expect(screen.getByText("পৃষ্ঠা 2 / 5")).toBeTruthy();
        expect(screen.getByText("Something not in the dictionary")).toBeTruthy();
        expect(localStorage.getItem("ihp-lang")).toBe("bn");
        await act(async () => screen.getByText("to-en").click());
        await waitFor(() => expect(screen.getByText("Selling Invoice")).toBeTruthy());
        expect(screen.getByPlaceholderText("Search")).toBeTruthy();
    });
});
