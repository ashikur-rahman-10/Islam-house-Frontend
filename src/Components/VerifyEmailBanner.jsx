import React, { useState } from "react";
import toast from "react-hot-toast";
import useAuth from "../Hooks/useAuth";
import { authErrorText } from "../utils/authErrors";

// Customers who signed up with an email address are asked to confirm it. Shopping still works while it is pending.
const VerifyEmailBanner = () => {
    const { needsEmailVerification, fbUser, resendVerification, refreshVerification } = useAuth();
    const [busy, setBusy] = useState(false);
    if (!needsEmailVerification) return null;
    const run = async (fn, ok) => { setBusy(true); try { await fn(); if (ok) toast.success(ok); } catch (e) { toast.error(authErrorText(e)); } finally { setBusy(false); } };
    return (
        <div className="alert alert-warning text-sm rounded-none justify-center flex-wrap gap-2" role="status">
            <span>Please confirm your email address <b>{fbUser.email}</b>. We sent you a link.</span>
            <button type="button" className="btn btn-xs" disabled={busy} onClick={() => run(resendVerification, "Verification email sent")}>Send it again</button>
            <button type="button" className="btn btn-xs btn-ghost" disabled={busy} onClick={() => run(refreshVerification)}>I have confirmed it</button>
        </div>
    );
};

export default VerifyEmailBanner;
