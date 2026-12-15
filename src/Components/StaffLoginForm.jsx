import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import useAuth from "../Hooks/useAuth";
import usePermissions from "../Hooks/usePermissions";
import { errMsg } from "../utils/format";

const DASH_PERMS = ["reports.financial", "reports.sales", "reports.ownSales", "payments.view", "expenses.view", "stock.view", "reports.inventory", "profit.view"];

// Staff sign in with a username and password (no email, no Firebase). Used inside the main login page (Staff tab) and on /employee-login.
const StaffLoginForm = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, employeeLogin, mustChangePassword } = useAuth();
    const { can, isStaff } = usePermissions();
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({ defaultValues: { username: "", password: "" } });
    const expired = new URLSearchParams(location.search).get("expired");

    // already signed in as staff: go to the right place
    useEffect(() => {
        if (!user || !isStaff) return;
        if (mustChangePassword) { navigate("/employee/profile", { replace: true }); return; }
        const home = can(...DASH_PERMS) ? "/admin" : can("pos.sell") ? "/pos" : "/admin";
        const from = location.state?.from;
        navigate(from && from !== "/employee-login" && from !== "/login" ? from : home, { replace: true });
    }, [user, isStaff, mustChangePassword]); // eslint-disable-line react-hooks/exhaustive-deps

    const submit = async ({ username, password }) => {
        setError("");
        try {
            await employeeLogin(username.trim(), password);
        } catch (e) {
            setError(errMsg(e)); // wrong details, too many attempts, or "account deactivated" - written by the server
        }
    };

    return (
        <div className="space-y-4">
            <h1 className="text-center text-2xl text-primary">Staff login</h1>
            {location.state?.changed && <div className="alert alert-success text-sm">Password changed. Please sign in with the new password.</div>}
            {expired && <div className="alert alert-warning text-sm">Your session ended. Please sign in again.</div>}
            {error && <div className="alert alert-error text-sm" role="alert">{error}</div>}
            <form onSubmit={handleSubmit(submit)} className="grid gap-3" noValidate>
                <label className="form-control">
                    <span className="label-text mb-1">Username</span>
                    <input className={`input input-bordered w-full ${errors.username ? "input-error" : ""}`} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false}
                        {...register("username", { required: "Enter your username" })} />
                    {errors.username && <span className="text-error text-xs mt-1">{errors.username.message}</span>}
                </label>
                <label className="form-control">
                    <span className="label-text mb-1">Password</span>
                    <div className="join w-full">
                        <input type={show ? "text" : "password"} className={`input input-bordered join-item w-full ${errors.password ? "input-error" : ""}`} autoComplete="current-password"
                            {...register("password", { required: "Enter your password" })} />
                        <button type="button" className="btn join-item" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FaEyeSlash /> : <FaEye />}</button>
                    </div>
                    {errors.password && <span className="text-error text-xs mt-1">{errors.password.message}</span>}
                </label>
                <button className="btn btn-primary min-h-11" disabled={isSubmitting}>{isSubmitting ? "Signing in…" : "Sign in"}</button>
            </form>
            <p className="text-center text-xs opacity-70">Forgot your password? Ask your administrator to reset it.</p>
        </div>
    );
};

export default StaffLoginForm;
