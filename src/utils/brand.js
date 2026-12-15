// Remembers the chosen logo so the start-up loading screen can show it before any data has loaded.
const KEY = "ihp_logo_url";

export const cacheLogo = (url) => {
    try {
        if (url) localStorage.setItem(KEY, url);
        else localStorage.removeItem(KEY);
    } catch {
        /* storage unavailable */
    }
};

export const getCachedLogo = () => {
    try {
        return localStorage.getItem(KEY) || "";
    } catch {
        return "";
    }
};

// The last public settings are remembered so the theme colours and shop name appear instantly on the next visit.
const SETTINGS_KEY = "ihp_public_settings";
export const cacheSettings = (data) => {
    try {
        if (data) localStorage.setItem(SETTINGS_KEY, JSON.stringify(data));
    } catch {
        /* storage unavailable */
    }
};
export const getCachedSettings = () => {
    try {
        return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || null;
    } catch {
        return null;
    }
};
