// Light or Dark. The choice is kept on this device only (localStorage). First visit: Light.
const KEY = "ihp_mode";

export const getMode = () => {
    try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch { return "light"; }
};

export const isDarkNow = (mode = getMode()) => mode === "dark";

// sets the daisyUI theme + browser colour scheme; returns whether dark is active
export const applyMode = (mode = getMode()) => {
    const dark = isDarkNow(mode);
    const el = document.documentElement;
    el.setAttribute("data-theme", dark ? "islamhouse-dark" : "islamhouse");
    el.style.colorScheme = dark ? "dark" : "light";
    return dark;
};

export const setMode = (mode) => {
    try { localStorage.setItem(KEY, mode === "dark" ? "dark" : "light"); } catch { /* private mode: still works for this visit */ }
    window.dispatchEvent(new Event("ihp:mode"));
};
