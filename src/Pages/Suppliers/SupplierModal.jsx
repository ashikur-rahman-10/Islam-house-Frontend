import React, { useEffect, useRef, useState } from "react";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useFormNav from "../../Hooks/useFormNav";
import LoadingButton from "../../Components/LoadingButton";
import { act } from "../../Components/Ui";

const Label = ({ title, children }) => (
    <label className="flex flex-col gap-1">
        <span className="pos-label">{title}</span>
        {children}
    </label>
);

// New supplier / edit supplier (name, phone, address). Keyboard: Enter = next box, Enter on the last box saves, Esc closes.
const SupplierModal = ({ supplier, onClose, onSaved }) => {
    const api = useAxiosSecure();
    const editing = !!supplier;
    const formRef = useRef(null);
    const { onEnter, onFormKeyDown } = useFormNav(formRef);
    const [f, setF] = useState({ name: supplier?.name || "", phone: supplier?.phone || "", address: supplier?.address || "", openingBalance: "" });
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        setTimeout(() => formRef.current?.querySelector("[data-nav]")?.focus(), 50);
        const onKey = (e) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    const save = async (e) => {
        e.preventDefault();
        if (f.name.trim().length < 2) return act(() => Promise.reject(new Error("Enter the supplier name")));
        setSaving(true);
        const body = { name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), ...(!editing && { openingBalance: Number(f.openingBalance) || 0 }) };
        const r = await act(() => (editing ? api.patch(`/suppliers/${supplier._id}`, body) : api.post("/suppliers", body)).then((x) => x.data), editing ? "Supplier updated" : "Supplier added");
        setSaving(false);
        if (r) onSaved(r);
    };
    const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
    return (
        <dialog open className="modal modal-open" data-theme="light">
            <form ref={formRef} onSubmit={save} onKeyDown={onFormKeyDown} className="modal-box max-w-md text-black space-y-3">
                <h3 className="font-bold text-lg">{editing ? "Edit supplier" : "New supplier"}</h3>
                <Label title="Supplier name *"><input data-nav className="input input-bordered w-full" autoComplete="off" value={f.name} onChange={set("name")} onKeyDown={onEnter} /></Label>
                <Label title="Phone"><input data-nav className="input input-bordered w-full" inputMode="tel" autoComplete="off" value={f.phone} onChange={set("phone")} onKeyDown={onEnter} /></Label>
                <Label title="Address"><input data-nav className="input input-bordered w-full" autoComplete="off" value={f.address} onChange={set("address")} onKeyDown={onEnter} /></Label>
                {!editing && (
                    <Label title="Opening balance we owe them (৳) — what was due before using this system">
                        <input data-nav type="number" min="0" className="input input-bordered w-full" value={f.openingBalance} onFocus={(e) => e.target.select()} onChange={set("openingBalance")} onKeyDown={onEnter} />
                    </Label>
                )}
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>Cancel (Esc)</button>
                    <LoadingButton className="btn btn-primary" loading={saving} loadingText="Saving…">{editing ? "Save changes" : "Add supplier"}</LoadingButton>
                </div>
                <p className="text-xs text-black/70">Enter = next box · Enter on the last box saves</p>
            </form>
            <div className="modal-backdrop"><button type="button" onClick={onClose} aria-label="Close" /></div>
        </dialog>
    );
};

export default SupplierModal;
