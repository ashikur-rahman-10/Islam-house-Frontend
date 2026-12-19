import React, { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import KeySelect from "../src/Components/POS/KeySelect";

const OPTS = [
    { value: "amount", label: "৳ Taka" },
    { value: "percent", label: "% Percent" },
];
const Host = ({ onNext }) => {
    const [v, setV] = useState("amount");
    return <KeySelect ariaLabel="Discount type" options={OPTS} value={v} onChange={setV} onNext={onNext} />;
};

describe("KeySelect", () => {
    it("opens by itself on focus with Taka highlighted", () => {
        render(<Host />);
        fireEvent.focus(screen.getByRole("combobox"));
        const opts = screen.getAllByRole("option");
        expect(opts).toHaveLength(2);
        expect(opts[0].getAttribute("aria-selected")).toBe("true");
    });
    it("arrow keys choose, Enter confirms and moves on", () => {
        const next = vi.fn();
        render(<Host onNext={next} />);
        const box = screen.getByRole("combobox");
        fireEvent.focus(box);
        fireEvent.keyDown(box, { key: "ArrowDown" });
        expect(box.textContent).toBe("% Percent");
        fireEvent.keyDown(box, { key: "Enter" });
        expect(next).toHaveBeenCalledTimes(1);
        expect(screen.queryAllByRole("option")).toHaveLength(0);
    });
    it("keeps the highlighted choice when the user just presses Tab", () => {
        render(<Host />);
        const box = screen.getByRole("combobox");
        fireEvent.focus(box);
        fireEvent.keyDown(box, { key: "ArrowDown" });
        fireEvent.keyDown(box, { key: "Tab" });
        fireEvent.blur(box);
        expect(box.textContent).toBe("% Percent");
    });
});
