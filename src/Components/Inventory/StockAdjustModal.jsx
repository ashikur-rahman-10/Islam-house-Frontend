import React, { useState } from "react";
import { adjust } from "../../api/inventoryApi";
import useSite from "../../Hooks/useSite";
import { act } from "../Ui";

const REASONS = {
    add: [["New stock received", "adjustment"], ["Opening stock (first-time entry)", "opening"], ["Found in a recount", "adjustment"], ["Other", "adjustment"]],
    remove: [["Damaged", "damage"], ["Lost or missing", "adjustment"], ["Given away / sample", "adjustment"], ["Recount correction", "adjustment"], ["Other", "adjustment"]],
    count: [["Stock count", "adjustment"]],
};
const TITLE = { add: "Add stock", remove: "Remove stock", count: "Set counted quantity" };

// One simple question at a time: how many, why. The server keeps the full history and takes oldest batches first when removing.
const StockAdjustModal = ({ api, item, mode, onClose, onDone }) => {
    const { catalog } = useSite();
    const [qty, setQty] = useState("");
    const [reason, setReason] = useState(REASONS[mode][0][0]);
    const [note, setNote] = useState("");
    const [cost, setCost] = useState("");
    const [expiry, setExpiry] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const n = Number(qty);
    const valid = qty !== "" && Number.isInteger(n) && n >= (mode === "count" ? 0 : 1);
    const after = !valid ? null : mode === "add" ? item.onHand + n : mode === "remove" ? item.onHand - n : n;
    const increases = mode === "add" || (mode === "count" && valid && n > item.onHand);
    const tooMany = mode === "remove" && valid && n > item.available;

    const submit = async () => {
        setError("");
        if (!valid) return setError("Enter a whole number");
        if (tooMany) return setError(`You can remove at most ${item.available} (the rest is reserved for orders)`);
        if (increases && !(Number(cost) > 0)) return setError("Enter what one unit cost you");
        setBusy(true);
        const type = REASONS[mode].find((r) => r[0] === reason)[1];
        const text = note.trim() ? `${reason}: ${note.trim()}` : reason;
        const body = {
            bookId: item._id, type, reason: text.length >= 3 ? text : `${text} (stock)`,
            ...(mode === "count" ? { newQuantity: n } : { quantityChange: mode === "add" ? n : -n }),
            ...(increases && { unitCost: Number(cost) }), ...(increases && expiry && { expiryDate: expiry }),
        };
        const r = await act(() => adjust(api, body), mode === "add" ? "Stock added" : mode === "remove" ? "Stock removed" : "Count saved");
        setBusy(false);
        if (r) onDone();
    };

    return (
        <dialog open className="modal modal-open">
            <div className="modal-box w-full max-w-md grid gap-3">
                <div>
                    <h3 className="font-bold text-lg">{TITLE[mode]}</h3>
                    <p className="text-sm opacity-80">{item.title} <span className="opacity-60">· {item.sku}</span></p>
                    <p className="text-sm">In stock now: <b>{item.onHand}</b>{item.reserved ? <span className="opacity-70"> ({item.reserved} reserved)</span> : null}</p>
                </div>
                <label className="form-control">
                    <span className="label-text mb-1">{mode === "count" ? "How many are there in total?" : mode === "add" ? "How many are you adding?" : "How many are you removing?"}</span>
                    <input type="number" inputMode="numeric" min={mode === "count" ? 0 : 1} className="input input-bordered input-lg w-full" autoFocus value={qty} onChange={(e) => setQty(e.target.value)} />
                </label>
                {after !== null && (
                    <div className="rounded-box bg-base-200 p-3 text-center text-lg" aria-live="polite">
                        {item.onHand} <span className="opacity-60">→</span> <b className={after <= 0 ? "text-error" : after <= item.reorderLevel ? "text-warning" : "text-success"}>{after}</b>
                    </div>
                )}
                {increases && (
                    <>
                        <label className="form-control"><span className="label-text mb-1">What did one unit cost you? (৳)</span><input type="number" step="0.01" min="0" inputMode="decimal" className="input input-bordered w-full" value={cost} onChange={(e) => setCost(e.target.value)} /></label>
                        {catalog.trackExpiry && <label className="form-control"><span className="label-text mb-1">Expiry date (if any)</span><input type="date" className="input input-bordered w-full" value={expiry} onChange={(e) => setExpiry(e.target.value)} /></label>}
                    </>
                )}
                {REASONS[mode].length > 1 && (
                    <label className="form-control"><span className="label-text mb-1">Why?</span>
                        <select className="select select-bordered w-full" value={reason} onChange={(e) => setReason(e.target.value)}>{REASONS[mode].map(([r]) => <option key={r}>{r}</option>)}</select>
                    </label>
                )}
                <label className="form-control"><span className="label-text mb-1">Note (optional)</span><input className="input input-bordered w-full" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
                {mode === "add" && <p className="text-xs opacity-70">Buying from a supplier? Record a Purchase instead, so the supplier and cost are kept together.</p>}
                {error && <div className="alert alert-error text-sm" role="alert">{error}</div>}
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose} disabled={busy}>Cancel</button>
                    <button type="button" className={`btn ${mode === "remove" ? "btn-error" : "btn-primary"}`} onClick={submit} disabled={busy}>{busy ? "Saving…" : mode === "count" ? "Save count" : TITLE[mode]}</button>
                </div>
            </div>
        </dialog>
    );
};

export default StockAdjustModal;
