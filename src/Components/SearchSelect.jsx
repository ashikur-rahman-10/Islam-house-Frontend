import React, { useEffect, useMemo, useRef, useState } from "react";

// Searchable single/multi selector with optional "create it now" for a name that does not exist yet.
// Touch friendly: 44px rows, big tap targets, closes on outside tap or Escape.
//   options:  [{ _id, name }]      value: id (single) or [ids] (multiple)
//   onCreate: async (name) => { _id, name } | null   (omit when the person may not create entries)
const SearchSelect = ({ label, options, value, onChange, multiple = false, onCreate, placeholder = "Type to search", disabled = false }) => {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState("");
    const [creating, setCreating] = useState(false);
    const box = useRef(null);
    const selected = useMemo(() => (multiple ? value || [] : value ? [value] : []).map(String), [value, multiple]);
    const byId = useMemo(() => new Map(options.map((o) => [String(o._id), o])), [options]);

    useEffect(() => {
        const close = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
        document.addEventListener("pointerdown", close);
        return () => document.removeEventListener("pointerdown", close);
    }, []);

    const term = q.trim().toLowerCase();
    const shown = options.filter((o) => !term || o.name.toLowerCase().includes(term)).slice(0, 50);
    const exact = options.some((o) => o.name.trim().toLowerCase() === term);

    const pick = (id) => {
        const s = String(id);
        if (multiple) onChange(selected.includes(s) ? selected.filter((x) => x !== s) : [...selected, s]);
        else { onChange(selected[0] === s ? "" : s); setOpen(false); }
        setQ("");
    };
    const create = async () => {
        setCreating(true);
        try {
            const made = await onCreate(q.trim());
            if (made) pick(made._id);
        } finally {
            setCreating(false);
        }
    };

    return (
        <div className="form-control" ref={box}>
            {label && <span className="label-text mb-1 text-sm">{label}</span>}
            <div className={`input input-bordered w-full h-auto min-h-11 flex flex-wrap items-center gap-1 py-1 ${disabled ? "opacity-60" : ""}`} onClick={() => !disabled && setOpen(true)}>
                {selected.map((id) => (
                    <span key={id} className="badge badge-primary gap-1 h-8">
                        {byId.get(id)?.name || "…"}
                        <button type="button" className="text-lg leading-none px-1" aria-label={`Remove ${byId.get(id)?.name || ""}`} onClick={(e) => { e.stopPropagation(); pick(id); }}>×</button>
                    </span>
                ))}
                <input
                    role="combobox" aria-expanded={open} aria-label={label} disabled={disabled}
                    className="flex-1 min-w-24 bg-transparent outline-none h-9"
                    placeholder={selected.length ? "" : placeholder} value={q}
                    onFocus={() => setOpen(true)} onChange={(e) => { setQ(e.target.value); setOpen(true); }}
                    onKeyDown={(e) => { if (e.key === "Escape") setOpen(false); if (e.key === "Enter") { e.preventDefault(); if (shown.length === 1 && !(onCreate && term && !exact)) pick(shown[0]._id); } }}
                />
            </div>
            {open && (
                <ul role="listbox" aria-multiselectable={multiple} className="menu bg-base-100 rounded-box shadow-lg border border-base-300 max-h-64 overflow-y-auto flex-nowrap mt-1 z-30">
                    {shown.map((o) => (
                        <li key={o._id} role="option" aria-selected={selected.includes(String(o._id))}>
                            <button type="button" className={`min-h-11 ${selected.includes(String(o._id)) ? "font-semibold" : ""}`} onClick={() => pick(o._id)}>
                                {selected.includes(String(o._id)) ? "✓ " : ""}{o.name}
                            </button>
                        </li>
                    ))}
                    {!shown.length && !onCreate && <li className="px-4 py-3 text-sm opacity-60">Nothing found</li>}
                    {onCreate && term && !exact && (
                        <li>
                            <button type="button" className="min-h-11 text-primary" disabled={creating} onClick={create}>
                                {creating ? "Creating…" : `+ Add “${q.trim()}”`}
                            </button>
                        </li>
                    )}
                </ul>
            )}
        </div>
    );
};

export default SearchSelect;
