import React, { useState } from "react";
import toast from "react-hot-toast";

const TYPE_LABEL = { bkash: "bKash", nagad: "Nagad", rocket: "Rocket", bank: "Bank" };
export const methodName = (m) => TYPE_LABEL[m] || m;

// Where to send the money: number (with copy button), account details and a QR picture that opens large.
// With several accounts for one method the customer picks one (selectedId / onSelect).
const PaymentAccounts = ({ accounts, method, selectedId, onSelect }) => {
    const [zoom, setZoom] = useState("");
    const list = accounts.filter((a) => a.method === method);
    if (!list.length) return null;

    const copy = async (text) => {
        try { await navigator.clipboard.writeText(text); toast.success("Copied"); } catch { toast.error("Could not copy. Please select and copy the number."); }
    };

    return (
        <div className="grid gap-2 sm:grid-cols-2" role={list.length > 1 && onSelect ? "radiogroup" : undefined} aria-label={`${methodName(method)} accounts`}>
            {list.map((a) => {
                const chosen = selectedId === a.id;
                return (
                    <div key={a.id} className={`rounded-box border p-3 grid gap-2 bg-base-100 ${chosen ? "border-primary ring-1 ring-primary" : "border-base-300"}`}>
                        <div className="flex items-start gap-2">
                            {onSelect && list.length > 1 && (
                                <input type="radio" className="radio radio-sm mt-1" name={`acct-${method}`} checked={chosen} onChange={() => onSelect(a.id)} aria-label={`Use ${a.label}`} />
                            )}
                            <div className="flex-1 min-w-0">
                                <div className="font-semibold">{a.label}{a.accountType ? <span className="badge badge-ghost badge-sm ml-2 capitalize">{a.accountType}</span> : null}</div>
                                {a.bankName && <div className="text-sm">{a.bankName}{a.branch ? `, ${a.branch}` : ""}</div>}
                                {a.accountName && <div className="text-sm opacity-80">Name: {a.accountName}</div>}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-lg break-all">{a.accountNumber}</span>
                            <button type="button" className="btn btn-xs min-h-8" onClick={() => copy(a.accountNumber)}>Copy</button>
                        </div>
                        {a.instructions && <p className="text-sm opacity-80 whitespace-pre-line">{a.instructions}</p>}
                        {a.qrUrl && (
                            <button type="button" className="w-32 h-32 rounded-box overflow-hidden border border-base-300 bg-white" onClick={() => setZoom(a.qrUrl)} aria-label={`Show ${a.label} QR code large`}>
                                <img src={a.qrUrl} alt={`${a.label} QR code`} className="w-full h-full object-contain" loading="lazy" />
                            </button>
                        )}
                    </div>
                );
            })}
            {zoom && (
                <dialog open className="modal modal-open" onClick={() => setZoom("")}>
                    <div className="modal-box max-w-sm bg-white text-black">
                        <img src={zoom} alt="QR code" className="w-full h-auto" />
                        <div className="modal-action"><button type="button" className="btn" onClick={() => setZoom("")}>Close</button></div>
                    </div>
                </dialog>
            )}
        </div>
    );
};

export default PaymentAccounts;
