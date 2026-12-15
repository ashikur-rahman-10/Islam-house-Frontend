// Small cookie helpers. Cookies are kept for tiny, non-secret preferences only (never logins or tokens:
// Firebase already keeps the sign-in safely, and the API lives on another address so these cookies are not sent to it).
const secure = () => typeof location !== "undefined" && location.protocol === "https:";

export const setCookie = (name, value, days = 180) => {
    if (typeof document === "undefined") return;
    const expires = new Date(Date.now() + days * 86400000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax${secure() ? "; Secure" : ""}`;
};

export const getCookie = (name) => {
    if (typeof document === "undefined") return null;
    const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
    if (!hit) return null;
    try { return decodeURIComponent(hit.slice(name.length + 1)); } catch { return null; }
};

export const deleteCookie = (name) => {
    if (typeof document === "undefined") return;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
};
