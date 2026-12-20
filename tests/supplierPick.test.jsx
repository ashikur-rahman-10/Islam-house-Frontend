import React, { useState } from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SupplierPick from "../src/Components/Suppliers/SupplierPick";

const SUP = [
    { _id: "a", name: "Alam Paper House", outstanding: 5000, status: "active" },
    { _id: "b", name: "Binding Corner", outstanding: 0, status: "active" },
];
const Host = ({ next }) => {
    const [v, setV] = useState("");
    return <SupplierPick id="v" suppliers={SUP} value={v} onChange={setV} onNext={next} />;
};

describe("SupplierPick", () => {
    it("type, arrow, Enter chooses the vendor and moves on", () => {
        const next = vi.fn();
        render(<Host next={next} />);
        const box = screen.getByRole("combobox");
        fireEvent.focus(box);
        fireEvent.change(box, { target: { value: "bi" } });
        expect(screen.getAllByRole("option")).toHaveLength(1);
        fireEvent.keyDown(box, { key: "Enter" });
        expect(next).toHaveBeenCalledTimes(1);
        fireEvent.blur(box);
        expect(box.value).toBe("Binding Corner");
    });
    it("arrow keys move between vendors", () => {
        render(<Host next={() => {}} />);
        const box = screen.getByRole("combobox");
        fireEvent.focus(box);
        fireEvent.keyDown(box, { key: "ArrowDown" });
        fireEvent.keyDown(box, { key: "Enter" });
        fireEvent.blur(box);
        expect(box.value).toBe("Binding Corner");
    });
});
