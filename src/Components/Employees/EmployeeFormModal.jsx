import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import { Field, act } from "../Ui";
import { assignableRoles, roleName } from "./roles";

// Create (no `employee`) or edit one employee. Email is optional and is never used to sign in.
const EmployeeFormModal = ({ api, employee, actorRole, selfId, onClose, onSaved }) => {
    const editing = !!employee;
    const [show, setShow] = useState(false);
    const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm({
        defaultValues: editing
            ? { name: employee.name, username: employee.username || "", phone: employee.phone || "", email: employee.email || "", role: employee.role }
            : { name: "", username: "", password: "", confirmPassword: "", phone: "", email: "", role: "cashier", forcePasswordChange: true },
    });
    const isSelf = editing && String(employee._id) === String(selfId);

    const save = async (v) => {
        const clean = (x) => (typeof x === "string" ? x.trim() : x);
        const body = editing
            ? { name: clean(v.name), username: clean(v.username).toLowerCase(), phone: clean(v.phone) || undefined, email: clean(v.email) ?? "", ...(isSelf ? {} : { role: v.role }) }
            : { name: clean(v.name), username: clean(v.username).toLowerCase(), password: v.password, confirmPassword: v.confirmPassword, role: v.role, phone: clean(v.phone) || "", ...(clean(v.email) && { email: clean(v.email) }), forcePasswordChange: !!v.forcePasswordChange };
        if (editing) { // send only what changed, so nothing is touched by accident
            for (const k of Object.keys(body)) if ((body[k] ?? "") === (employee[k] ?? "")) delete body[k];
            if (!Object.keys(body).length) { onClose(); return; }
        }
        const r = await act(() => (editing ? api.patch(`/employees/${employee._id}`, body) : api.post("/employees", body)).then((x) => x.data), editing ? "Employee updated" : "Employee created");
        if (r) onSaved(r);
    };

    return (
        <dialog open className="modal modal-open">
            <form onSubmit={handleSubmit(save)} className="modal-box w-full max-w-lg max-h-[92vh] overflow-y-auto grid gap-2" noValidate>
                <h3 className="font-bold text-lg">{editing ? `Edit ${employee.name}` : "New employee"}</h3>
                <Field label="Full name" error={errors.name?.message}><input className="input input-bordered w-full" {...register("name", { required: "Required", minLength: { value: 2, message: "At least 2 characters" } })} /></Field>
                <Field label="Username (used to sign in)" error={errors.username?.message}>
                    <input className="input input-bordered w-full" autoCapitalize="none" autoComplete="off" spellCheck={false} disabled={isSelf}
                        {...register("username", { required: "Required", pattern: { value: /^[a-zA-Z0-9][a-zA-Z0-9._-]{2,29}$/, message: "3-30 letters, numbers, dot, dash or underscore" } })} />
                </Field>
                {!editing && (
                    <>
                        <Field label="Password" error={errors.password?.message}>
                            <div className="join w-full">
                                <input type={show ? "text" : "password"} autoComplete="new-password" className="input input-bordered join-item w-full" {...register("password", { required: "Required", minLength: { value: 8, message: "At least 8 characters" } })} />
                                <button type="button" className="btn join-item" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FaEyeSlash /> : <FaEye />}</button>
                            </div>
                        </Field>
                        <Field label="Confirm password" error={errors.confirmPassword?.message}>
                            <input type={show ? "text" : "password"} autoComplete="new-password" className="input input-bordered w-full" {...register("confirmPassword", { required: "Required", validate: (x) => x === watch("password") || "The passwords do not match" })} />
                        </Field>
                    </>
                )}
                <Field label="Role">
                    <select className="select select-bordered w-full" disabled={isSelf} {...register("role")}>
                        {assignableRoles(actorRole).map((r) => <option key={r} value={r}>{roleName(r)}</option>)}
                    </select>
                </Field>
                <div className="grid grid-cols-2 gap-2">
                    <Field label="Phone (optional)" error={errors.phone?.message}><input className="input input-bordered w-full" inputMode="tel" {...register("phone", { pattern: { value: /^(01\d{9})?$/, message: "Like 01XXXXXXXXX" } })} /></Field>
                    <Field label="Email (optional)" error={errors.email?.message}><input type="email" className="input input-bordered w-full" {...register("email")} /></Field>
                </div>
                {!editing && (
                    <label className="label cursor-pointer justify-start gap-2"><input type="checkbox" className="checkbox checkbox-sm" {...register("forcePasswordChange")} />Ask the employee to choose a new password at the first sign-in</label>
                )}
                {!editing && <p className="text-xs opacity-70">After saving, use "Permissions" to give or take away individual rights.</p>}
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose} disabled={isSubmitting}>Cancel</button>
                    <button className="btn btn-primary" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Save"}</button>
                </div>
            </form>
            <div className="modal-backdrop"><button type="button" onClick={onClose} aria-label="Close" /></div>
        </dialog>
    );
};

export default EmployeeFormModal;
