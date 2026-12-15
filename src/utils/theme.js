// Runtime theme: the shop owner picks a main colour in Settings and the whole site follows it.
// DaisyUI/Tailwind read these CSS variables, so setting them on <html> restyles every button, link, badge and background.
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (c) => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
export const luminance = (hex) => { const [r, g, b] = hexToRgb(hex).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
export const isHex = (v) => /^#[0-9a-fA-F]{6}$/.test(v || "");

// text colour that stays readable on top of a given background colour
export const readableOn = (hex) => (contrast(hex, "#ffffff") >= contrast(hex, "#111827") ? "#ffffff" : "#111827");

export const RADII = {
    soft: { box: "0.75rem", field: "0.5rem", selector: "0.75rem" },
    round: { box: "1.25rem", field: "0.9rem", selector: "9999px" },
    sharp: { box: "0.25rem", field: "0.2rem", selector: "0.2rem" },
};

export const PRESET_COLORS = [
    { name: "Green", hex: "#0b8043" }, { name: "Teal", hex: "#0f766e" }, { name: "Blue", hex: "#2563eb" },
    { name: "Indigo", hex: "#4f46e5" }, { name: "Purple", hex: "#7c3aed" }, { name: "Pink", hex: "#be185d" },
    { name: "Red", hex: "#dc2626" }, { name: "Orange", hex: "#c2410c" }, { name: "Slate", hex: "#475569" },
];

// all other colours (soft backgrounds, borders, dark footer) are derived from the main colour, so one pick restyles everything
const mixHex = (hex, other, t) => {
    const a = hexToRgb(hex); const b = hexToRgb(other);
    return `#${a.map((v, i) => Math.round(v * (1 - t) + b[i] * t).toString(16).padStart(2, "0")).join("")}`;
};

// dark = true: same brand colours on dark surfaces. A dark brand colour is lightened so links/buttons stay readable.
export const themeVars = ({ primary, accent, radius } = {}, dark = false) => {
    const base = isHex(primary) ? primary : "#0b8043";
    const p = dark && luminance(base) < 0.25 ? mixHex(base, "#ffffff", 0.4) : base;
    const a = isHex(accent) ? accent : "#f0bb3b";
    const r = RADII[radius] || RADII.soft;
    if (dark) {
        return {
            "--color-primary": p,
            "--color-primary-content": readableOn(p),
            "--color-secondary": "color-mix(in oklch, var(--color-primary) 30%, #14171a)",
            "--color-secondary-content": "color-mix(in oklch, var(--color-primary) 35%, white)",
            "--color-accent": a,
            "--color-accent-content": readableOn(a),
            "--color-neutral": "color-mix(in oklch, var(--color-primary) 25%, #0b0d10)",
            "--color-neutral-content": "#e6ece8",
            "--color-base-100": "color-mix(in oklch, var(--color-primary) 6%, #14171a)",
            "--color-base-200": "color-mix(in oklch, var(--color-primary) 5%, #0d0f12)",
            "--color-base-300": "color-mix(in oklch, var(--color-primary) 14%, #1f2429)",
            "--color-base-content": "color-mix(in oklch, var(--color-primary) 6%, #eef2ef)",
            "--radius-box": r.box, "--radius-field": r.field, "--radius-selector": r.selector,
        };
    }
    return {
        "--color-primary": p,
        "--color-primary-content": readableOn(p),
        "--color-secondary": "color-mix(in oklch, var(--color-primary) 22%, white)",
        "--color-secondary-content": "color-mix(in oklch, var(--color-primary) 70%, black)",
        "--color-accent": a,
        "--color-accent-content": readableOn(a),
        "--color-neutral": "color-mix(in oklch, var(--color-primary) 35%, black)",
        "--color-neutral-content": "color-mix(in oklch, var(--color-primary) 8%, white)",
        "--color-base-200": "color-mix(in oklch, var(--color-primary) 5%, white)",
        "--color-base-300": "color-mix(in oklch, var(--color-primary) 12%, white)",
        "--color-base-content": "color-mix(in oklch, var(--color-primary) 18%, #101010)",
        "--radius-box": r.box, "--radius-field": r.field, "--radius-selector": r.selector,
    };
};

// Every colour variable this file can set, in either mode. Dark mode sets some that Light mode leaves to the stylesheet,
// so switching back to Light must first remove ALL of them, otherwise old dark colours stay behind until the page is reloaded.
const allKeys = (theme) => [...new Set([...Object.keys(themeVars(theme, false)), ...Object.keys(themeVars(theme, true))])];

export const applyTheme = (theme, el = typeof document !== "undefined" ? document.documentElement : null, dark = false) => {
    if (!el) return;
    allKeys(theme).forEach((k) => el.style.removeProperty(k));
    Object.entries(themeVars(theme, dark)).forEach(([k, v]) => el.style.setProperty(k, v));
};
