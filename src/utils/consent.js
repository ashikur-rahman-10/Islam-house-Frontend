import { deleteCookie, getCookie, setCookie } from "./cookies";

export const CONSENT_COOKIE = "ihp_consent"; // "all" | "necessary"
export const RECENT_COOKIE = "ihp_recent";
export const OPEN_SETTINGS_EVENT = "ihp:cookie-settings";

export const getConsent = () => {
    const v = getCookie(CONSENT_COOKIE);
    return v === "all" || v === "necessary" ? v : null;
};

// "necessary" removes every optional cookie straight away
export const setConsent = (value) => {
    setCookie(CONSENT_COOKIE, value, 180);
    if (value !== "all") deleteCookie(RECENT_COOKIE);
};

export const openCookieSettings = () => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT));

// ---- recently viewed items: a short list of slugs, stored only with the visitor's OK ----
const MAX_RECENT = 6;

export const getRecent = () => {
    if (getConsent() !== "all") return [];
    try {
        const list = JSON.parse(getCookie(RECENT_COOKIE) || "[]");
        return Array.isArray(list) ? list.filter((s) => typeof s === "string").slice(0, MAX_RECENT) : [];
    } catch { return []; }
};

export const addRecent = (slug) => {
    if (!slug || getConsent() !== "all") return;
    const next = [slug, ...getRecent().filter((s) => s !== slug)].slice(0, MAX_RECENT);
    setCookie(RECENT_COOKIE, JSON.stringify(next), 30);
};
