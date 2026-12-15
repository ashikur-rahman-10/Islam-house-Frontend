import React, { useEffect, useState } from "react";
import { OPEN_SETTINGS_EVENT, getConsent, setConsent } from "../utils/consent";

// Shown once on the storefront; "Cookie settings" in the footer reopens it.
const CookieConsent = () => {
    const [open, setOpen] = useState(() => getConsent() === null);

    useEffect(() => {
        const reopen = () => setOpen(true);
        window.addEventListener(OPEN_SETTINGS_EVENT, reopen);
        return () => window.removeEventListener(OPEN_SETTINGS_EVENT, reopen);
    }, []);

    if (!open) return null;
    const choose = (value) => { setConsent(value); setOpen(false); };

    return (
        <div role="dialog" aria-label="Cookie settings" className="fixed inset-x-0 bottom-0 z-50 p-3 no-print" style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}>
            <div className="max-w-3xl mx-auto bg-base-100 border border-base-300 shadow-xl rounded-box p-4 grid gap-3 sm:flex sm:items-center">
                <p className="text-sm flex-1">
                    We keep one small cookie to remember this choice. With your OK we also remember the items you recently looked at on this device. No ads, no tracking, and your sign-in is never stored in a cookie.
                </p>
                <div className="flex gap-2 flex-wrap">
                    <button type="button" className="btn btn-sm min-h-11 flex-1 sm:flex-none" onClick={() => choose("necessary")}>Necessary only</button>
                    <button type="button" className="btn btn-sm btn-primary min-h-11 flex-1 sm:flex-none" onClick={() => choose("all")}>Accept all</button>
                </div>
            </div>
        </div>
    );
};

export default CookieConsent;
