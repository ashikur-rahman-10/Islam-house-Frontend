import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { act } from "../Ui";
import { errMsg } from "../../utils/format";
import { fileToUploadBase64 } from "../../utils/image";

const BLANK = (method = "bkash") => ({
    id: `acc-${Math.random().toString(36).slice(2, 10)}`, method, label: "", accountNumber: "", accountName: "", accountType: "",
    bankName: "", branch: "", instructions: "", qrUrl: "", active: true,
});

// Super Admin: the bKash / Nagad / Rocket / bank accounts customers pay to, each with an optional QR picture.
const PaymentAccountsSettings = ({ settings, canEdit }) => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const [list, setList] = useState(settings?.paymentAccounts || []);
    const [busy, setBusy] = useState("");
    useEffect(() => { setList(settings?.paymentAccounts || []); }, [settings]);

    const change = (id, patch) => setList((l) => l.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    const upload = async (id, file) => {
        if (!file) return;
        setBusy(id);
        try {
            const image = await fileToUploadBase64(file, 800);
            const r = await api.post("/uploads/payment-qr", { image, name: "payment-qr" });
            change(id, { qrUrl: r.data.url });
            toast.success("QR uploaded. Press Save accounts to keep it.");
        } catch (e) { toast.error(errMsg(e)); } finally { setBusy(""); }
    };
    const save = async () => {
        const body = list.map((a) => ({ ...a, label: a.label.trim() || a.method, accountNumber: a.accountNumber.trim() }));
        if (body.some((a) => !a.accountNumber)) { toast.error("Every account needs an account / mobile number"); return; }
        if (await act(() => api.patch("/settings", { paymentAccounts: body }).then((r) => r.data), "Payment accounts saved")) {
            qc.invalidateQueries({ queryKey: ["settings"] }); qc.invalidateQueries({ queryKey: ["public-settings"] });
        }
    };

    return (
        <section className="bg-base-100 p-4 rounded-box grid gap-3">
            <div>
                <h2 className="font-semibold">Online payment accounts</h2>
                <p className="text-xs opacity-70">Customers see these (with the QR picture) when they choose bKash, Nagad, Rocket or bank at checkout. Turn the methods themselves on above. Only Super Admin can change this.</p>
            </div>
            {list.length === 0 && <p className="text-sm opacity-70">No accounts yet.</p>}
            {list.map((a) => (
                <div key={a.id} className="border border-base-300 rounded-box p-3 grid gap-2 sm:grid-cols-2">
                    <label className="text-sm">Method
                        <select className="select select-bordered w-full" disabled={!canEdit} value={a.method} onChange={(e) => change(a.id, { method: e.target.value })}>
                            <option value="bkash">bKash</option><option value="nagad">Nagad</option><option value="rocket">Rocket</option><option value="bank">Bank</option>
                        </select>
                    </label>
                    <label className="text-sm">Name shown to customers
                        <input className="input input-bordered w-full" disabled={!canEdit} maxLength={40} placeholder="e.g. bKash Personal" value={a.label} onChange={(e) => change(a.id, { label: e.target.value })} />
                    </label>
                    <label className="text-sm">{a.method === "bank" ? "Account number" : "Mobile number"}
                        <input className="input input-bordered w-full" disabled={!canEdit} inputMode="numeric" value={a.accountNumber} onChange={(e) => change(a.id, { accountNumber: e.target.value })} />
                    </label>
                    <label className="text-sm">Account holder name
                        <input className="input input-bordered w-full" disabled={!canEdit} value={a.accountName} onChange={(e) => change(a.id, { accountName: e.target.value })} />
                    </label>
                    {a.method === "bank" ? (
                        <>
                            <label className="text-sm">Bank name<input className="input input-bordered w-full" disabled={!canEdit} value={a.bankName} onChange={(e) => change(a.id, { bankName: e.target.value })} /></label>
                            <label className="text-sm">Branch<input className="input input-bordered w-full" disabled={!canEdit} value={a.branch} onChange={(e) => change(a.id, { branch: e.target.value })} /></label>
                        </>
                    ) : (
                        <label className="text-sm">Account type
                            <select className="select select-bordered w-full" disabled={!canEdit} value={a.accountType} onChange={(e) => change(a.id, { accountType: e.target.value })}>
                                <option value="">Not shown</option><option value="personal">Personal</option><option value="agent">Agent</option><option value="merchant">Merchant</option>
                            </select>
                        </label>
                    )}
                    <label className="text-sm sm:col-span-2">Instruction for the customer (optional)
                        <textarea className="textarea textarea-bordered w-full" rows={2} maxLength={300} disabled={!canEdit} placeholder="e.g. Use Send Money, and write your order number as reference." value={a.instructions} onChange={(e) => change(a.id, { instructions: e.target.value })} />
                    </label>
                    <div className="sm:col-span-2 flex items-center gap-3 flex-wrap">
                        {a.qrUrl && <img src={a.qrUrl} alt="QR" className="w-20 h-20 object-contain bg-white rounded border border-base-300" />}
                        {canEdit && <input type="file" accept="image/jpeg,image/png,image/webp" className="file-input file-input-bordered file-input-sm" disabled={busy === a.id} onChange={(e) => upload(a.id, e.target.files?.[0])} />}
                        {busy === a.id && <span className="loading loading-spinner loading-sm" />}
                        {canEdit && a.qrUrl && <button type="button" className="btn btn-xs" onClick={() => change(a.id, { qrUrl: "" })}>Remove QR</button>}
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between gap-2">
                        <label className="label cursor-pointer gap-2"><input type="checkbox" className="toggle toggle-sm toggle-primary" disabled={!canEdit} checked={a.active !== false} onChange={(e) => change(a.id, { active: e.target.checked })} />Show to customers</label>
                        {canEdit && <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => setList((l) => l.filter((x) => x.id !== a.id))}>Delete</button>}
                    </div>
                </div>
            ))}
            {canEdit && (
                <div className="flex gap-2 flex-wrap">
                    <button type="button" className="btn btn-sm" onClick={() => setList((l) => [...l, BLANK()])} disabled={list.length >= 12}>+ Add account</button>
                    <button type="button" className="btn btn-sm btn-primary" onClick={save}>Save accounts</button>
                </div>
            )}
        </section>
    );
};

export default PaymentAccountsSettings;
