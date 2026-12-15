import React, { useState } from "react";
import { FcGoogle } from "react-icons/fc";
import toast from "react-hot-toast";
import useAuth from "../Hooks/useAuth";
import LoadingButton from "./LoadingButton";

const GoogleSignIn = () => {
    const { login } = useAuth();
    const [busy, setBusy] = useState(false);

    const handleLogin = async () => {
        setBusy(true);
        try {
            await login();
        } catch (error) {
            if (error?.code !== "auth/popup-closed-by-user") {
                toast.error("Google sign-in failed. Please try again.");
            }
        } finally {
            setBusy(false);
        }
    };

    return (
        <LoadingButton
            type="button"
            className="btn btn-outline w-full rounded-3xl"
            loading={busy}
            loadingText="Signing in…"
            onClick={handleLogin}
        >
            <FcGoogle className="text-2xl" />
            Continue with Google
        </LoadingButton>
    );
};

export default GoogleSignIn;
