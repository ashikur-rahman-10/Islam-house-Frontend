import React, { useState } from "react";
import { searchBooks } from "../api/posApi";
import useSite from "../Hooks/useSite";

// The items inside a package. The package has one price; when it is sold, each item here leaves stock automatically.
// value: [{ bookId, title, quantity }]
const ComboEditor = ({ api, value, onChange, selfId }) => {
    const { L } = useSite();
    const [q, setQ] = useState("");
    const [hits, setHits] = useState([]);
    const find = async (text) => {
        setQ(text);
        if (text.trim().length < 2) return setHits([]);
        try { setHits((await searchBooks(api, text)).items.filter((b) => !b.isCombo && String(b._id) !== String(selfId) && !value.some((c) => String(c.bookId) === String(b._id)))); } catch { setHits([]); }
    };
    const add = (b) => { onChange([...value, { bookId: b._id, title: b.title, quantity: 1 }]); setQ(""); setHits([]); };
    const set = (id, quantity) => onChange(value.map((c) => (String(c.bookId) === String(id) ? { ...c, quantity } : c)));
    return (
        <div className="md:col-span-2 border border-base-300 rounded-box p-3 grid gap-2 bg-base-200/40">
            <div>
                <div className="font-medium">What is inside this package?</div>
                <p className="text-xs opacity-70">Choose the {L.itemsLower} that make up the package and how many of each. When a package is sold, each of these {L.itemsLower} is taken out of stock automatically, and a return puts them back. The package itself has no stock to enter.</p>
            </div>
            {value.length === 0 && <p className="text-sm text-warning">No {L.itemsLower} added yet. Without them the package is treated as one ordinary item with its own stock.</p>}
            {value.map((c) => (
                <div key={String(c.bookId)} className="flex items-center gap-2 flex-wrap bg-base-100 rounded-box p-2">
                    <span className="flex-1 min-w-40 text-sm">{c.title || "Item"}</span>
                    <label className="flex items-center gap-1 text-sm">Quantity
                        <input type="number" min="1" max="1000" className="input input-bordered input-sm w-20" value={c.quantity} onChange={(e) => set(c.bookId, Math.max(1, Math.floor(Number(e.target.value)) || 1))} />
                    </label>
                    <button type="button" className="btn btn-xs btn-ghost min-h-9" onClick={() => onChange(value.filter((x) => String(x.bookId) !== String(c.bookId)))}>Remove</button>
                </div>
            ))}
            <input className="input input-bordered input-sm w-full" placeholder={`Search a ${L.itemLower} to add`} aria-label="Add an item" value={q} onChange={(e) => find(e.target.value)} />
            {hits.length > 0 && (
                <ul className="menu bg-base-100 rounded-box border border-base-300 max-h-52 overflow-y-auto flex-nowrap">
                    {hits.map((b) => <li key={b._id}><button type="button" className="min-h-11 justify-between" onClick={() => add(b)}><span>{b.title}</span><span className="opacity-60 text-xs">{b.sku}</span></button></li>)}
                </ul>
            )}
        </div>
    );
};

export default ComboEditor;
