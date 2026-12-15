import React, { useState } from "react";
import defaultLogo from "../assets/Images/logo.png";
import { getCachedLogo, getCachedSettings } from "../utils/brand";

// Branded full-screen loader: only for app start-up / session checks, never for ordinary saves.
const LoadingScreen = ({ message = "Loading…", error = "", onRetry }) => {
    const [failed, setFailed] = useState(false);
    const cached = getCachedLogo();
    const shopName = getCachedSettings()?.company?.name || "Islam House Publications";
    return (
        <div
            className="min-h-screen w-full flex flex-col items-center justify-center gap-6 bg-gradient-to-br from-base-200 to-base-300 px-4 text-center"
            role="status"
            aria-live="polite"
        >
            <img
                src={cached && !failed ? cached : defaultLogo}
                onError={() => setFailed(true)}
                alt={shopName}
                className="w-64 sm:w-80 h-auto ihp-logo-pulse"
            />
            {!error && <div className="ihp-bar" aria-hidden="true" />}
            <p className="opacity-70 text-sm">{error || message}</p>
            {error && onRetry && (
                <button className="btn btn-primary btn-sm" onClick={onRetry}>
                    Try again
                </button>
            )}
        </div>
    );
};

export default LoadingScreen;
