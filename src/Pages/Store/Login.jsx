import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FaEye, FaEyeSlash } from "react-icons/fa";
import GoogleSignIn from "../../Components/GoogleSignIn";
import StaffLoginForm from "../../Components/StaffLoginForm";
import BrandLogo from "../../Components/BrandLogo";
import useAuth from "../../Hooks/useAuth";
import useSite from "../../Hooks/useSite";
import { authErrorText } from "../../utils/authErrors";
import { useDocTitle } from "../../Components/Ui";

const EMAIL_RULE = { required: "Enter your email", pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" } };

// Customers come first: sign in, create an account, or reset a forgotten password. Staff switch to the Staff tab on this same page.
const Login = () => {
    useDocTitle("Sign in");
    const navigate = useNavigate();
    const location = useLocation();
    const { fbUser, user, authError, loginWithEmail, registerWithEmail, resetPassword } = useAuth();
    const { L } = useSite();
    const [who, setWho] = useState(new URLSearchParams(location.search).get("staff") ? "staff" : "customer"); // customer is the default
    const [view, setView] = useState("signin"); // signin | signup | reset
    const [show, setShow] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");
    const { register, handleSubmit, watch, reset, formState: { errors, isSubmitting } } = useForm({ defaultValues: { name: "", email: "", password: "", confirm: "" } });

    useEffect(() => {
        if (fbUser && user) navigate(location.state?.from || (user.role === "customer" ? "/" : "/admin"), { replace: true });
    }, [fbUser, user, navigate, location.state]);

    const go = (v) => { setView(v); setError(""); setNotice(""); reset({ name: "", email: watch("email"), password: "", confirm: "" }); };

    const submit = async (v) => {
        setError(""); setNotice("");
        try {
            if (view === "signin") await loginWithEmail(v.email, v.password);
            else if (view === "signup") { await registerWithEmail({ name: v.name, email: v.email, password: v.password }); toast.success("Account created. Please check your email to confirm it."); }
            else { await resetPassword(v.email); setNotice("If an account exists for this email, a reset link is on its way. Check your inbox (and spam)."); }
        } catch (e) {
            setError(authErrorText(e));
        }
    };

    // a plain function (not a component) so the input keeps focus while typing
    const passwordField = ({ name, label, rules, autoComplete }) => (
        <label key={name} className="form-control">
            <span className="label-text mb-1">{label}</span>
            <div className="join w-full">
                <input type={show ? "text" : "password"} autoComplete={autoComplete} className={`input input-bordered join-item w-full ${errors[name] ? "input-error" : ""}`} {...register(name, rules)} />
                <button type="button" className="btn join-item" onClick={() => setShow((x) => !x)} aria-label={show ? "Hide password" : "Show password"}>{show ? <FaEyeSlash /> : <FaEye />}</button>
            </div>
            {errors[name] && <span className="text-error text-xs mt-1">{errors[name].message}</span>}
        </label>
    );

    return (
        <div className="min-h-[70vh] w-full rounded-box bg-gradient-to-br from-base-200 to-base-300 flex items-center justify-center flex-col py-10 px-4">
            <div className="flex flex-col md:flex-row max-w-5xl mx-auto h-full justify-center gap-8 md:gap-20 items-center w-full">
                <div className="md:w-[480px] w-full max-w-sm md:max-w-none hidden md:block"><BrandLogo className="w-full" /></div>
                <div className="md:w-96 w-full max-w-md">
                    <div className="p-6 md:p-8 bg-base-100/90 text-base-content rounded-2xl shadow-2xl space-y-4">
                        <BrandLogo className="h-16 w-auto mx-auto md:hidden" />
                        <div role="tablist" className="tabs tabs-box w-full">
                            <button role="tab" type="button" className={`tab flex-1 ${who === "customer" ? "tab-active" : ""}`} onClick={() => setWho("customer")}>I am a customer</button>
                            <button role="tab" type="button" className={`tab flex-1 ${who === "staff" ? "tab-active" : ""}`} onClick={() => setWho("staff")}>I am staff</button>
                        </div>
                        {who === "staff" ? <StaffLoginForm /> : (<>
                        {view !== "reset" && (
                            <div role="tablist" className="tabs tabs-box w-full">
                                <button role="tab" type="button" className={`tab flex-1 ${view === "signin" ? "tab-active" : ""}`} onClick={() => go("signin")}>Sign in</button>
                                <button role="tab" type="button" className={`tab flex-1 ${view === "signup" ? "tab-active" : ""}`} onClick={() => go("signup")}>Create account</button>
                            </div>
                        )}
                        <h1 className="text-center text-2xl text-primary">{view === "signin" ? "Welcome back" : view === "signup" ? "Create your account" : "Reset your password"}</h1>
                        <p className="text-center text-sm opacity-70">
                            {view === "reset" ? "Enter your email and we will send you a link to choose a new password." : `Sign in to order ${L.itemsLower} and track your orders.`}
                        </p>
                        {(error || authError) && <div role="alert" className="alert alert-error text-sm">{error || authError}</div>}
                        {notice && <div role="status" className="alert alert-success text-sm">{notice}</div>}

                        <form onSubmit={handleSubmit(submit)} className="grid gap-3" noValidate>
                            {view === "signup" && (
                                <label className="form-control">
                                    <span className="label-text mb-1">Your name</span>
                                    <input className={`input input-bordered w-full ${errors.name ? "input-error" : ""}`} autoComplete="name" {...register("name", { required: "Enter your name", minLength: { value: 2, message: "At least 2 characters" } })} />
                                    {errors.name && <span className="text-error text-xs mt-1">{errors.name.message}</span>}
                                </label>
                            )}
                            <label className="form-control">
                                <span className="label-text mb-1">Email</span>
                                <input type="email" inputMode="email" autoComplete="email" className={`input input-bordered w-full ${errors.email ? "input-error" : ""}`} {...register("email", EMAIL_RULE)} />
                                {errors.email && <span className="text-error text-xs mt-1">{errors.email.message}</span>}
                            </label>
                            {view !== "reset" && passwordField({ name: "password", label: "Password", autoComplete: view === "signin" ? "current-password" : "new-password", rules: view === "signup" ? { required: "Choose a password", minLength: { value: 8, message: "At least 8 characters" } } : { required: "Enter your password" } })}
                            {view === "signup" && passwordField({ name: "confirm", label: "Type the password again", autoComplete: "new-password", rules: { required: "Type it again", validate: (x) => x === watch("password") || "The passwords do not match" } })}
                            <button className="btn btn-primary min-h-11" disabled={isSubmitting}>
                                {isSubmitting ? "Please wait…" : view === "signin" ? "Sign in" : view === "signup" ? "Create account" : "Send reset link"}
                            </button>
                        </form>

                        {view === "signin" && <button type="button" className="link text-sm block mx-auto" onClick={() => go("reset")}>Forgot your password?</button>}
                        {view === "reset" && <button type="button" className="link text-sm block mx-auto" onClick={() => go("signin")}>← Back to sign in</button>}

                        {view !== "reset" && (
                            <>
                                <div className="divider text-xs opacity-70 my-1">or</div>
                                <GoogleSignIn />
                            </>
                        )}
                        </>)}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Login;
