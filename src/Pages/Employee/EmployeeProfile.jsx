import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useAuth from "../../Hooks/useAuth";
import { Badge, Page, useDocTitle } from "../../Components/Ui";
import { dateTime, errMsg } from "../../utils/format";

const label = (r) => String(r || "").replace(/_/g, " ");

// My own profile: see my details and change my own password. I cannot change my role or permissions here.
const EmployeeProfile = () => {
    useDocTitle("My profile");
    const api = useAxiosSecure();
    const navigate = useNavigate();
    const { user, permissions, authType, mustChangePassword, logout } = useAuth();
    const [show, setShow] = useState(false);
    const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();

    const change = async (v) => {
        try {
            await api.post("/employee-auth/change-password", v);
            toast.success("Password changed");
            await logout(); // every old session was ended by the server
            navigate("/employee-login", { replace: true, state: { changed: true } });
        } catch (e) {
            toast.error(errMsg(e));
        }
    };

    return (
        <Page title="My profile">
            {mustChangePassword && <div className="alert alert-warning text-sm">Please choose a new password before you continue. The one you have was set by an administrator.</div>}
            <div className="bg-base-100 rounded-box p-4 grid gap-1 text-sm">
                <div className="text-lg font-semibold">{user.name}</div>
                <div>Username: <b>{user.username || "—"}</b></div>
                <div>Role: <Badge status={user.status} /> <span className="capitalize">{label(user.role)}</span></div>
                <div>Last sign-in: {user.lastLoginAt ? dateTime(user.lastLoginAt) : "—"}</div>
                <details className="mt-2">
                    <summary className="cursor-pointer">What I can do ({permissions.includes("*") ? "everything" : permissions.length})</summary>
                    <div className="flex flex-wrap gap-1 mt-2">{permissions.includes("*") ? <span className="badge">All permissions</span> : permissions.map((p) => <span key={p} className="badge badge-ghost">{p}</span>)}</div>
                </details>
            </div>

            {authType === "employee" ? (
                <form onSubmit={handleSubmit(change)} className="bg-base-100 rounded-box p-4 grid gap-3 max-w-md" noValidate>
                    <h2 className="font-semibold">Change password</h2>
                    {[["currentPassword", "Current password", "current-password"], ["newPassword", "New password (at least 8 characters)", "new-password"], ["confirmPassword", "Type the new password again", "new-password"]].map(([name, text, ac]) => (
                        <label key={name} className="form-control">
                            <span className="label-text mb-1">{text}</span>
                            <input type={show ? "text" : "password"} autoComplete={ac} className={`input input-bordered w-full ${errors[name] ? "input-error" : ""}`}
                                {...register(name, {
                                    required: "Required",
                                    ...(name !== "currentPassword" && { minLength: { value: 8, message: "At least 8 characters" } }),
                                    ...(name === "confirmPassword" && { validate: (x) => x === watch("newPassword") || "The passwords do not match" }),
                                })} />
                            {errors[name] && <span className="text-error text-xs mt-1">{errors[name].message}</span>}
                        </label>
                    ))}
                    <label className="label cursor-pointer justify-start gap-2"><input type="checkbox" className="checkbox checkbox-sm" checked={show} onChange={(e) => setShow(e.target.checked)} />{show ? <FaEyeSlash /> : <FaEye />} Show passwords</label>
                    <button className="btn btn-primary min-h-11" disabled={isSubmitting}>{isSubmitting ? "Saving…" : "Change password"}</button>
                    <p className="text-xs opacity-70">After changing it you will be signed out everywhere and sign in again with the new password.</p>
                </form>
            ) : (
                <p className="text-sm opacity-70">This account signs in with Google, so there is no password to change here.</p>
            )}
        </Page>
    );
};

export default EmployeeProfile;
