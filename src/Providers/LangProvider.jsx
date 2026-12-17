import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import BN from "../i18n/bn";

const KEY = "ihp-lang";
const PATTERNS = [
    [/^Page (\d+) \/ (\d+)$/, (m) => `পৃষ্ঠা ${m[1]} / ${m[2]}`],
    [/^Showing (\d+) of (\d+)$/, (m) => `${m[2]} টির মধ্যে ${m[1]} টি`],
];

const read = () => {
    try { return localStorage.getItem(KEY) === "bn" ? "bn" : "en"; } catch { return "en"; }
};

// translate one piece of text (used by toasts and dialogs too)
export const tr = (text) => {
    if (typeof text !== "string" || read() !== "bn") return text;
    const key = text.trim();
    if (BN[key]) return text.replace(key, BN[key]);
    for (const [re, fn] of PATTERNS) { const m = key.match(re); if (m) return text.replace(key, fn(m)); }
    return text;
};

export const LangContext = createContext({ lang: "en", setLang: () => {}, t: (x) => x });

// Walks the admin screens and swaps any text found in the dictionary. The original text is remembered, so switching back to English is exact.
const SCOPE = ".admin-area, .swal2-container";
const ATTRS = ["placeholder", "aria-label", "title"];
const swap = (text) => {
    const key = text.trim();
    if (!key) return null;
    const out = BN[key] || PATTERNS.map(([re, fn]) => { const m = key.match(re); return m ? fn(m) : null; }).find(Boolean);
    return out ? text.replace(key, out) : null;
};

const LangProvider = ({ children }) => {
    const [lang, setLangState] = useState(read);
    const setLang = useCallback((l) => {
        try { localStorage.setItem(KEY, l); } catch { /* private mode: the choice just lasts for this visit */ }
        setLangState(l);
    }, []);
    const t = useCallback((x) => (lang === "bn" ? (BN[x] || x) : x), [lang]);

    useEffect(() => {
        document.documentElement.lang = lang === "bn" ? "bn" : "en";
        const textRec = new Map(); // text node -> { orig, out }
        const attrRec = new Map(); // element -> { attr -> { orig, out } }

        const handleText = (n) => {
            const rec = textRec.get(n);
            if (rec && n.nodeValue === rec.out) return;              // still our translation
            const out = swap(n.nodeValue);
            if (out) { textRec.set(n, { orig: n.nodeValue, out }); n.nodeValue = out; } else textRec.delete(n);
        };
        const handleAttrs = (el) => {
            for (const a of ATTRS) {
                const v = el.getAttribute?.(a); if (!v) continue;
                const rec = attrRec.get(el)?.[a];
                if (rec && v === rec.out) continue;
                const out = swap(v);
                if (out) { const m = attrRec.get(el) || {}; m[a] = { orig: v, out }; attrRec.set(el, m); el.setAttribute(a, out); }
            }
        };
        const sweep = () => {
            document.querySelectorAll(SCOPE).forEach((root) => {
                const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                for (let n = w.nextNode(); n; n = w.nextNode()) {
                    const p = n.parentElement; if (p && (/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || p.closest(".invoice-sheet"))) continue;
                    handleText(n);
                }
                handleAttrs(root); root.querySelectorAll("[placeholder],[aria-label],[title]").forEach((el) => { if (!el.closest(".invoice-sheet")) handleAttrs(el); });
            });
        };
        const restore = () => {
            textRec.forEach((r, n) => { if (n.nodeValue === r.out) n.nodeValue = r.orig; });
            attrRec.forEach((m, el) => Object.entries(m).forEach(([a, r]) => { if (el.getAttribute(a) === r.out) el.setAttribute(a, r.orig); }));
            textRec.clear(); attrRec.clear();
        };

        if (lang !== "bn") return undefined;
        let raf = 0;
        const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(sweep); };
        sweep();
        const obs = new MutationObserver(schedule);
        obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
        return () => { obs.disconnect(); cancelAnimationFrame(raf); restore(); };
    }, [lang]);

    const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
    return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
};

export default LangProvider;
