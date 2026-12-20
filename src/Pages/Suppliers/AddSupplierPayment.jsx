import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { tr } from "../../Providers/LangProvider";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import useFormNav from "../../Hooks/useFormNav";
import KeySelect from "../../Components/POS/KeySelect";
import LoadingButton from "../../Components/LoadingButton";
import SupplierPick from "../../Components/Suppliers/SupplierPick";
import SupplierVoucher from "../../Components/Suppliers/SupplierVoucher";
import { Page, act, useDocTitle } from "../../Components/Ui";
import { date, dateTime, money, requestId, today } from "../../utils/format";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"].map((m) => ({ value: m, label: m }));
const NEW = "new";
const Label = ({ title, children, className = "" }) => (
    <label className={`flex flex-col gap-1 ${className}`}>
        <span className="pos-label">{title}</span>
        {children}
    </label>
);
const blank = { supplierId: "", target: "", billNumber: "", billAmount: "", billDate: "", amount: "", discount: "", method: "cash", reference: "", note: "" };
const r2 = (n) => Math.round(n * 100) / 100;

// Pay a vendor bill by bill. A payment is for ONE thing: an open bill, the opening balance, a brand-new bill, or the vendor's other due.
// Money paid and a negotiated discount both reduce that bill; whatever is left stays due on it and can be paid any time later.
const AddSupplierPayment = () => {
    useDocTitle("Add vendor payment");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const [params] = useSearchParams();
    const formRef = useRef(null);
    const { goNext, onEnter, onFormKeyDown } = useFormNav(formRef);
    const [f, setF] = useState(blank);
    const [saving, setSaving] = useState(false);
    const [voucherId, setVoucherId] = useState(null);
    const [find, setFind] = useState("");
    const [hi, setHi] = useState(0);
    const rid = useRef(requestId());
    const prefill = useRef({ done: false });
    const pending = useRef(null); // a bill just saved: select it as soon as the list has it
    const set = (patch) => setF((cur) => ({ ...cur, ...patch }));
    const canView = can("supplierPayments.view");

    const sup = useQuery({ queryKey: ["suppliers"], queryFn: () => api.get("/suppliers").then((r) => r.data) });
    const suppliers = sup.data || [];
    const vendor = suppliers.find((s) => s._id === f.supplierId);

    // this vendor's bills: open ones, the opening balance, and any other due
    const led = useQuery({ queryKey: ["vendor-ledger", f.supplierId], queryFn: () => api.get(`/supplier-payments/bills/${f.supplierId}`).then((r) => r.data), enabled: !!f.supplierId });
    const ledger = led.data;
    const openBills = (ledger?.bills || []).filter((b) => b.due > 0);
    const targets = useMemo(() => {
        if (!ledger) return [{ value: NEW, label: "＋ New bill" }];
        return [
            ...openBills.map((b) => ({ value: b._id, label: `Bill ${b.billNumber} · due ${money(b.due)}` })),
            ...(ledger.opening.due > 0 ? [{ value: "opening", label: `Opening balance · due ${money(ledger.opening.due)}` }] : []),
            ...(ledger.general.due > 0 ? [{ value: "general", label: `Other due (purchases / production) · ${money(ledger.general.due)}` }] : []),
            { value: NEW, label: "＋ New bill" },
        ];
    }, [ledger]); // eslint-disable-line react-hooks/exhaustive-deps

    // choose what to pay: the first open bill, or a new bill when nothing is due (coming from a supplier's page it can be preset)
    useEffect(() => {
        if (!ledger) return;
        if (pending.current) {
            if (targets.some((t) => t.value === pending.current)) {
                set({ target: pending.current });
                pending.current = null;
            }
            return;
        }
        if (!prefill.current.done && params.get("supplierId") === f.supplierId) {
            prefill.current.done = true;
            const want = params.get("newBill") ? NEW : params.get("target") || params.get("billId");
            const pick = targets.find((t) => t.value === want) ? want : null;
            if (pick) {
                const due = pick === "opening" ? ledger.opening.due : pick === "general" ? ledger.general.due : pick === NEW ? 0 : ledger.bills.find((b) => b._id === pick)?.due || 0;
                set({ target: pick, ...(params.get("pay") === "full" && due > 0 && { amount: String(due) }) });
                return;
            }
        }
        if (!targets.some((t) => t.value === f.target)) set({ target: targets[0].value });
    }, [ledger, targets]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        const id = params.get("supplierId");
        if (id && suppliers.length && !f.supplierId && suppliers.some((s) => s._id === id)) {
            set({ supplierId: id });
            setTimeout(() => document.getElementById("vp-target")?.focus(), 150);
        } else if (!id) setTimeout(() => document.getElementById("vp-vendor")?.focus(), 80);
    }, [suppliers]); // eslint-disable-line react-hooks/exhaustive-deps

    const isNew = f.target === NEW;
    const chosenBill = openBills.find((b) => b._id === f.target) || (ledger?.bills || []).find((b) => b._id === f.target);
    const billTotal = isNew ? Number(f.billAmount) || 0 : f.target === "opening" ? ledger?.opening.amount || 0 : chosenBill?.amount || 0;
    const billDue = isNew ? billTotal : f.target === "opening" ? ledger?.opening.due || 0 : f.target === "general" ? ledger?.general.due || 0 : chosenBill?.due || 0;
    const amount = Number(f.amount) || 0;
    const discount = Number(f.discount) || 0;
    const left = r2(billDue - amount - discount);
    const billOnly = isNew && !(amount > 0) && !(discount > 0);
    const capped = f.target !== "general";
    const problem = !f.supplierId ? "Choose a vendor"
        : isNew && !f.billNumber.trim() ? "Enter the vendor's bill number"
        : isNew && !(billTotal > 0) ? "Enter the bill amount"
        : !billOnly && !(amount > 0 || discount > 0) ? "Enter the amount paid or a discount"
        : capped && left < 0 ? `This is more than what is due on the bill (${money(billDue)})`
        : amount > 0 && f.method !== "cash" && !f.reference.trim() ? "Enter the transaction reference" : "";

    const hist = useQuery({
        queryKey: ["supplier-payments", "vendor", f.supplierId],
        queryFn: () => api.get("/supplier-payments", { params: { supplierId: f.supplierId, limit: 50 } }).then((r) => r.data),
        enabled: !!f.supplierId && canView,
    });
    const found = useQuery({
        queryKey: ["supplier-payments", "find", find],
        queryFn: () => api.get("/supplier-payments", { params: { q: find.trim(), limit: 8 } }).then((r) => r.data.items),
        enabled: canView && find.trim().length >= 2,
    });

    const save = async (e) => {
        e?.preventDefault();
        if (saving) return;
        if (problem) return toast.error(tr(problem));
        setSaving(true);
        const body = {
            requestId: rid.current, supplierId: f.supplierId,
            ...(isNew ? { newBill: { billNumber: f.billNumber.trim(), amount: billTotal, ...(f.billDate && { billDate: new Date(`${f.billDate}T12:00:00+06:00`).toISOString() }) } }
                : f.target === "opening" || f.target === "general" ? { target: f.target } : { billId: f.target }),
            ...(amount > 0 && { amount, method: f.method, ...(f.reference.trim() && { reference: f.reference.trim() }) }),
            ...(discount > 0 && { discount }),
            ...(f.note.trim() && { note: f.note.trim() }),
        };
        const r = await act(() => api.post("/supplier-payments", body).then((x) => x.data), billOnly ? "Bill saved" : "Payment saved");
        setSaving(false);
        if (!r) return;
        rid.current = requestId();
        pending.current = billOnly && r.bill ? r.bill._id : null;
        setF({ ...blank, supplierId: f.supplierId, target: "" });
        qc.invalidateQueries({ queryKey: ["suppliers"] });
        qc.invalidateQueries({ queryKey: ["vendor-ledger"] });
        qc.invalidateQueries({ queryKey: ["supplier-payments"] });
        qc.invalidateQueries({ queryKey: ["supplier-detail"] });
        qc.invalidateQueries({ queryKey: ["accounts"] });
        if (r.payment) setVoucherId(r.payment._id);
        else setTimeout(() => document.getElementById("vp-amount")?.focus(), 150); // bill saved: on to paying it
    };

    const closeVoucher = () => {
        setVoucherId(null);
        setTimeout(() => document.getElementById("vp-target")?.focus(), 60);
    };

    const rows = hist.data?.items || [];
    const results = found.data || [];
    const summary = useMemo(() => ({ paid: rows.reduce((s, r) => s + r.amount, 0), discount: rows.reduce((s, r) => s + (r.discount || 0), 0) }), [rows]);

    return (
        <Page title="Add vendor payment">
            {canView && (
                <div className="pos-card text-black relative max-w-xl" data-theme="light">
                    <Label title="Find a payment (payment no., vendor name or bill no.) — ↑ ↓ and Enter to open">
                        <input
                            className="input input-bordered input-sm w-full"
                            placeholder="e.g. SPAY-26-012 or vendor name"
                            autoComplete="off"
                            value={find}
                            onChange={(e) => { setFind(e.target.value); setHi(0); }}
                            onKeyDown={(e) => {
                                if (e.key === "ArrowDown") { e.preventDefault(); setHi((h) => Math.min(h + 1, results.length - 1)); }
                                else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
                                else if (e.key === "Enter" && results[hi]) { e.preventDefault(); setVoucherId(results[hi]._id); setFind(""); }
                                else if (e.key === "Escape") setFind("");
                            }}
                        />
                    </Label>
                    {find.trim().length >= 2 && (
                        <ul className="absolute z-20 left-3 right-3 mt-1 bg-white border border-base-300 shadow-lg rounded-box p-1 max-h-72 overflow-auto">
                            {results.map((p, n) => (
                                <li key={p._id} onMouseEnter={() => setHi(n)} onMouseDown={(e) => { e.preventDefault(); setVoucherId(p._id); setFind(""); }} className={`flex justify-between gap-2 px-3 py-2 rounded-md cursor-pointer ${n === hi ? "bg-primary text-primary-content" : ""}`}>
                                    <span>{p.paymentNumber} · {p.supplierName}</span>
                                    <span className="text-sm">{money(p.amount)} · {dateTime(p.paidAt)}</span>
                                </li>
                            ))}
                            {!results.length && !found.isFetching && <li className="px-3 py-2 text-sm opacity-70">No payment found</li>}
                        </ul>
                    )}
                </div>
            )}

            <div className="grid lg:grid-cols-5 gap-4 items-start">
                <form ref={formRef} onSubmit={save} onKeyDown={onFormKeyDown} className="pos-card text-black space-y-3 lg:col-span-3" data-theme="light">
                    <h2 className="pos-title">Payment details</h2>
                    <div className="grid sm:grid-cols-2 gap-3 items-start">
                        <Label title="Vendor (supplier) *" className="sm:col-span-2">
                            <SupplierPick id="vp-vendor" suppliers={suppliers} value={f.supplierId} onChange={(v) => set({ supplierId: v, target: "", amount: "", discount: "" })} onNext={goNext} />
                        </Label>
                        <Label title="Pay which bill? (↑ ↓ to choose)" className="sm:col-span-2">
                            <KeySelect id="vp-target" data-nav ariaLabel="Pay which bill" options={targets} value={f.target} onChange={(v) => set({ target: v, amount: "", discount: "" })} onNext={goNext} />
                        </Label>
                        {isNew && (
                            <>
                                <Label title="Vendor bill / memo number *">
                                    <input data-nav className="input input-bordered input-sm w-full" autoComplete="off" value={f.billNumber} onChange={(e) => set({ billNumber: e.target.value })} onKeyDown={onEnter} />
                                </Label>
                                <Label title="Bill amount (৳) *">
                                    <input data-nav type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={f.billAmount} onFocus={(e) => e.target.select()} onChange={(e) => set({ billAmount: e.target.value })} onKeyDown={onEnter} />
                                </Label>
                                <Label title="Bill date">
                                    <input data-nav type="date" className="input input-bordered input-sm w-full" max={today()} value={f.billDate} onChange={(e) => set({ billDate: e.target.value })} onKeyDown={onEnter} />
                                </Label>
                            </>
                        )}
                        {!isNew && chosenBill && (
                            <div className="sm:col-span-2 text-sm bg-base-200 rounded-box p-2 grid grid-cols-2 sm:grid-cols-4 gap-2">
                                <div><div className="text-black/70">Bill</div><div className="font-semibold">{chosenBill.billNumber}</div></div>
                                <div><div className="text-black/70">Bill date</div><div className="font-semibold">{date(chosenBill.billDate)}</div></div>
                                <div><div className="text-black/70">Bill amount</div><div className="font-semibold">{money(chosenBill.amount)}</div></div>
                                <div><div className="text-black/70">Paid / waived so far</div><div className="font-semibold">{money(chosenBill.paid + chosenBill.discount)}</div></div>
                            </div>
                        )}
                        <Label title="Amount paid now (৳) — F8 = whole due">
                            <input
                                id="vp-amount" data-nav type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={f.amount}
                                onFocus={(e) => e.target.select()} onChange={(e) => set({ amount: e.target.value })}
                                onKeyDown={(e) => {
                                    if (e.key === "F8") { e.preventDefault(); if (billDue > 0) set({ amount: String(Math.max(0, r2(billDue - discount))) }); return; }
                                    onEnter(e);
                                }}
                            />
                        </Label>
                        <Label title="Discount (৳) — the part the vendor waives">
                            <input data-nav type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={f.discount} onFocus={(e) => e.target.select()} onChange={(e) => set({ discount: e.target.value })} onKeyDown={onEnter} />
                        </Label>
                        <Label title="Paid by">
                            <KeySelect data-nav ariaLabel="Paid by" options={METHODS} value={f.method} onChange={(v) => set({ method: v })} onNext={goNext} />
                        </Label>
                        {f.method !== "cash" && (
                            <Label title="Transaction reference *">
                                <input data-nav className="input input-bordered input-sm w-full" autoComplete="off" value={f.reference} onChange={(e) => set({ reference: e.target.value })} onKeyDown={onEnter} />
                            </Label>
                        )}
                        <Label title="Note / description" className="sm:col-span-2">
                            <input data-nav className="input input-bordered input-sm w-full" autoComplete="off" maxLength={500} value={f.note} onChange={(e) => set({ note: e.target.value })} onKeyDown={onEnter} />
                        </Label>
                    </div>
                    <div className="text-sm bg-base-200 rounded-box p-3 grid grid-cols-2 gap-y-1">
                        <span>Payment date</span>
                        <span className="text-right font-medium">{`Set automatically when saved (${today().split("-").reverse().join("/")})`}</span>
                        <span>Due on this bill now</span>
                        <span className="text-right font-medium">{f.supplierId ? money(billDue) : "—"}</span>
                        <span>This payment clears</span>
                        <span className="text-right font-medium">{money(amount + discount)}</span>
                        <span>Still due on this bill (pay later)</span>
                        <span className={`text-right font-bold ${left > 0 ? "text-error" : left < 0 ? "text-warning" : ""}`}>{f.supplierId ? (left < 0 ? `advance ${money(-left)}` : money(left)) : "—"}</span>
                        <span>Vendor total due after this</span>
                        <span className="text-right font-medium">{vendor ? money(r2((vendor.outstanding || 0) + (isNew ? billTotal : 0) - amount - discount)) : "—"}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <LoadingButton className="btn btn-primary btn-sm" loading={saving} loadingText="Saving…">
                            {billOnly ? "Save bill only (Ctrl+Enter)" : "Save payment (Ctrl+Enter)"}
                        </LoadingButton>
                        {problem && f.supplierId && <span className="text-xs text-error">{problem}</span>}
                        <span className="text-xs text-black/70">Enter = next box · ↑ ↓ choose in a list · Enter on the last box saves</span>
                    </div>
                </form>

                <section className="pos-card text-black lg:col-span-2 space-y-2" data-theme="light">
                    <h2 className="pos-title">{vendor ? `${vendor.name} — payments` : "Vendor payments"}</h2>
                    {!vendor ? (
                        <p className="text-sm text-black/70">Choose a vendor to see what is due and every earlier payment, with its date and time.</p>
                    ) : (
                        <>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div className="bg-base-200 rounded-box p-2"><div className="text-black/70">Total billed</div><div className="font-bold">{money((vendor.openingBalance || 0) + vendor.purchased)}</div></div>
                                <div className="bg-base-200 rounded-box p-2"><div className="text-black/70">Due</div><div className={`font-bold ${vendor.outstanding > 0 ? "text-error" : ""}`}>{money(vendor.outstanding)}</div></div>
                            </div>
                            {!canView ? (
                                <p className="text-xs text-black/70">You do not have permission to see payment history.</p>
                            ) : hist.isLoading ? (
                                <p className="text-sm">Loading…</p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="table table-sm">
                                        <thead><tr className="text-black"><th>Payment</th><th>Date & time</th><th>Bill</th><th className="text-right">Paid</th><th className="text-right">Disc.</th></tr></thead>
                                        <tbody>
                                            {rows.map((p) => (
                                                <tr key={p._id} className="hover">
                                                    <td><button type="button" className="link link-primary" onClick={() => setVoucherId(p._id)}>{p.paymentNumber}</button></td>
                                                    <td className="whitespace-nowrap">{dateTime(p.paidAt)}</td>
                                                    <td>{p.billNumber || "—"}</td>
                                                    <td className="text-right">{money(p.amount)}</td>
                                                    <td className="text-right">{money(p.discount || 0)}</td>
                                                </tr>
                                            ))}
                                            {!rows.length && <tr><td colSpan={5} className="text-center text-black/70">No payment yet</td></tr>}
                                        </tbody>
                                        {rows.length > 0 && <tfoot><tr className="font-bold text-black"><td colSpan={3}>Total</td><td className="text-right">{money(summary.paid)}</td><td className="text-right">{money(summary.discount)}</td></tr></tfoot>}
                                    </table>
                                </div>
                            )}
                        </>
                    )}
                </section>
            </div>
            {voucherId && <SupplierVoucher id={voucherId} onClose={closeVoucher} />}
        </Page>
    );
};

export default AddSupplierPayment;
