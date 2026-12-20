import React, { useState } from "react";
import { money } from "../../utils/format";

// Choose a supplier from the keyboard: type part of the name, ↑ ↓ to move, Enter to choose (and go to the next box).
const SupplierPick = ({ suppliers, value, onChange, onNext, id }) => {
    const [q, setQ] = useState("");
    const [open, setOpen] = useState(false);
    const [hi, setHi] = useState(0);
    const chosen = suppliers.find((s) => s._id === value);
    const list = suppliers.filter((s) => s.status !== "inactive" && s.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 50);
    const pick = (s, el) => {
        onChange(s._id);
        setOpen(false);
        setQ("");
        if (el) onNext?.(el);
    };
    return (
        <div className="relative">
            <input
                id={id}
                data-nav
                className="input input-bordered input-sm w-full"
                placeholder="Type the vendor name…"
                autoComplete="off"
                role="combobox"
                aria-expanded={open}
                value={open ? q : chosen?.name || ""}
                onFocus={(e) => {
                    setOpen(true);
                    setQ("");
                    setHi(0);
                    e.target.select();
                }}
                onBlur={() => setOpen(false)}
                onChange={(e) => {
                    setQ(e.target.value);
                    setHi(0);
                }}
                onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setHi((h) => Math.min(h + 1, list.length - 1));
                    } else if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setHi((h) => Math.max(h - 1, 0));
                    } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
                        e.preventDefault();
                        const el = e.currentTarget;
                        if (open && list[hi]) pick(list[hi], el);
                        else if (chosen) onNext?.(el);
                    } else if (e.key === "Escape") setOpen(false);
                }}
            />
            {open && (
                <ul role="listbox" className="absolute z-20 w-full max-h-64 overflow-auto bg-white border border-base-300 shadow-lg rounded-box mt-1 p-1">
                    {list.map((s, n) => (
                        <li
                            key={s._id}
                            role="option"
                            aria-selected={n === hi}
                            onMouseEnter={() => setHi(n)}
                            onMouseDown={(e) => {
                                e.preventDefault();
                                pick(s, document.getElementById(id));
                            }}
                            className={`flex justify-between gap-2 px-3 py-2 rounded-md cursor-pointer ${n === hi ? "bg-primary text-primary-content" : ""}`}
                        >
                            <span>{s.name}</span>
                            <span className="text-sm opacity-80">{s.outstanding > 0 ? `due ${money(s.outstanding)}` : s.outstanding < 0 ? `advance ${money(-s.outstanding)}` : "no due"}</span>
                        </li>
                    ))}
                    {!list.length && <li className="px-3 py-2 text-sm opacity-70">No vendor found</li>}
                </ul>
            )}
        </div>
    );
};

export default SupplierPick;
