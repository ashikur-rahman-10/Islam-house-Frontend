import React, { createContext, useCallback, useEffect, useMemo, useState } from "react";
import BN_BASE from "../i18n/bn";
import BN_PAGES from "../i18n/bnPages";
import BN_REPORTS from "../i18n/bnReports";
import BN_NEW from "../i18n/bnNew";

// later files win when the same English text is in more than one
const BN = { ...BN_NEW, ...BN_BASE, ...BN_PAGES, ...BN_REPORTS }; // the older dictionaries win when a text is in both

const KEY = "ihp-lang";
// text with a changing part (numbers, names): [pattern, build(match, translate)]
const PATTERNS = [
    [/^Page (\d+) \/ (\d+)$/, (m) => `পৃষ্ঠা ${m[1]} / ${m[2]}`],
    [/^Showing (\d+) of (\d+)$/, (m) => `${m[2]} টির মধ্যে ${m[1]} টি`],
    [/^Sales from the old software \((.*)\)$/, (m) => `পুরনো সফটওয়্যারের বিক্রি (${m[1]})`],
    [/^(.+) \((\d+) bills\)$/, (m, T) => `${T(m[1])} (${m[2]} টি বিল)`],
    [/^(\d+) invoices?$/, (m) => `${m[1]} টি ইনভয়েস`],
    [/^(\d+) customers?$/, (m) => `${m[1]} জন কাস্টমার`],
    [/^(\d+) copies$/, (m) => `${m[1]} কপি`],
    [/^(\d+) payments?$/, (m) => `${m[1]} টি পেমেন্ট`],
    [/^(\d+) entries$/, (m) => `${m[1]} টি এন্ট্রি`],
    [/^(\d+) returns?$/, (m) => `${m[1]} টি রিটার্ন`],
    [/^(\d+) pcs$/, (m) => `${m[1]} পিস`],
    // POS, expenses, suppliers, permissions, invoice edit
    [/^Invoice (\S+) created$/, (m) => `ইনভয়েস ${m[1]} তৈরি হয়েছে`],
    [/^1\. Add (.+)$/, (m, T) => `১. ${T(m[1])} যোগ করুন`],
    [/^2\. (.+)s in this sale$/, (m, T) => `২. এই বিক্রিতে ${T(m[1] + "s")}`],
    [/^Add another (.+) \(F2\)$/, (m, T) => `আরেকটি ${T(m[1])} যোগ করুন (F2)`],
    [/^Search above \(or scan a barcode\) to add the first (.+)$/, (m, T) => `প্রথম ${T(m[1])} যোগ করতে ওপরে সার্চ করুন (বা বারকোড স্ক্যান করুন)`],
    [/^(\d+) items · (.+)$/, (m, T) => `${m[1]} টি পণ্য · ${T(m[2])}`],
    [/^\(due (.+)\)$/, (m) => `(বাকি ${m[1]})`],
    [/^(.*) · Price: (.+) · In stock: (\d+)$/, (m, T) => `${m[1]} · দাম: ${T(m[2])} · স্টকে আছে: ${m[3]}`],
    [/^(.+) · stock (\d+)$/, (m) => `${m[1]} · স্টক ${m[2]}`],
    [/^You can edit until (.+)$/, (m) => `এডিট করতে পারবেন ${m[1]} পর্যন্ত`],
    [/^Edited (\d+)× · last (.+)$/, (m) => `${m[1]} বার এডিট · শেষবার ${m[2]}`],
    [/^Edit invoice (\S+)$/, (m) => `ইনভয়েস ${m[1]} এডিট`],
    [/^Invoice editing: when can (.+) edit an invoice\?$/, (m) => `ইনভয়েস এডিট: ${m[1]} কখন ইনভয়েস এডিট করতে পারবেন?`],
    [/^Dashboard: what can (.+) see\?$/, (m) => `ড্যাশবোর্ড: ${m[1]} কী কী দেখতে পারবেন?`],
    [/^Void (.+)\?$/, (m) => `${m[1]} বাতিল করবেন?`],
    [/^(.+) will go out of the (.+) account\. It is not a business expense\.$/, (m) => `${m[1]} ${m[2]} অ্যাকাউন্ট থেকে বের হবে। এটি ব্যবসার খরচ নয়।`],
    [/^(.+) — payments$/, (m) => `${m[1]} — পেমেন্ট`],
    [/^Total \((\d+) payments\)$/, (m) => `মোট (${m[1]} টি পেমেন্ট)`],
    [/^Settle full due \((.+)\)$/, (m) => `পুরো বাকি পরিশোধ (${m[1]})`],
    [/^Total billed includes (.+) of book-production work billed by this vendor\.$/, (m) => `মোট বিলের মধ্যে ${m[1]} এই ভেন্ডরের বই-প্রকাশনা কাজের বিল।`],
    [/^Set automatically when saved \((.+)\)$/, (m) => `সেভ করার সময় নিজে থেকে বসবে (${m[1]})`],
    [/^Bill (.+) · due (.+)$/, (m) => `বিল ${m[1]} · বাকি ${m[2]}`],
    [/^Opening balance · due (.+)$/, (m) => `শুরুর বাকি · বাকি ${m[1]}`],
    [/^Other due \(purchases \/ production\) · (.+)$/, (m) => `অন্যান্য বাকি (ক্রয় / প্রকাশনা কাজ) · ${m[1]}`],
    [/^This is more than what is due on the bill \((.+)\)$/, (m) => `এটি বিলের বাকি (${m[1]}) এর চেয়ে বেশি`],
    [/^Bill (.+) is already saved for (.+)\. Choose it from the list to pay it\.$/, (m) => `বিল ${m[1]} ${m[2]} এর জন্য আগেই সংরক্ষিত আছে। পেমেন্ট করতে তালিকা থেকে বেছে নিন।`],
    [/^🔔 (\d+) new online order\(s\) waiting to be confirmed$/, (m) => `🔔 ${m[1]} টি নতুন অনলাইন অর্ডার নিশ্চিত করার অপেক্ষায়`],
    [/^(\d+) new online order\(s\) to confirm$/, (m) => `${m[1]} টি নতুন অনলাইন অর্ডার নিশ্চিত করুন`],
    [/^(\d+) new online order\(s\) arrived$/, (m) => `${m[1]} টি নতুন অনলাইন অর্ডার এসেছে`],
    [/^Amount due to the vendor: (.+?)( \(advance (.+)\))?$/, (m) => `ভেন্ডরকে দেয় বাকি: ${m[1]}${m[3] ? ` (অগ্রিম ${m[3]})` : ""}`],
    [/^due (.+)$/, (m) => `বাকি ${m[1]}`],
    [/^advance (.+)$/, (m) => `অগ্রিম ${m[1]}`],
    [/^The customer has already paid (.+), which is more than the new total (.+)\. .*$/, (m) => `কাস্টমার ইতিমধ্যে ${m[1]} দিয়েছেন, যা নতুন মোট ${m[2]} এর চেয়ে বেশি। মোট অন্তত পরিশোধিত টাকার সমান রাখুন, অথবা রিটার্ন/রিফান্ড রেকর্ড করুন।`],
];

const read = () => {
    try { return localStorage.getItem(KEY) === "bn" ? "bn" : "en"; } catch { return "en"; }
};

// translate one piece of text (used by toasts and dialogs too)
export const tr = (text) => {
    if (typeof text !== "string" || read() !== "bn") return text;
    const key = text.trim();
    if (BN[key]) return text.replace(key, BN[key]);
    for (const [re, fn] of PATTERNS) { const m = key.match(re); if (m) return text.replace(key, fn(m, (x) => BN[x] || x)); }
    return text;
};

export const LangContext = createContext({ lang: "en", setLang: () => {}, t: (x) => x });

// Walks the admin screens and swaps any text found in the dictionary. The original text is remembered, so switching back to English is exact.
const SCOPE = ".admin-area, .swal2-container";
const ATTRS = ["placeholder", "aria-label", "title"];
const swap = (text) => {
    const key = text.trim();
    if (!key) return null;
    const out = BN[key] || PATTERNS.map(([re, fn]) => { const m = key.match(re); return m ? fn(m, (x) => BN[x] || x) : null; }).find(Boolean);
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
            if (out) { textRec.set(n, { orig: n.nodeValue, out }); n.nodeValue = out; } else {
                textRec.delete(n);
                // English text with no Bangla yet: in the browser console, [...window.__bnMissing] lists them
                const t = n.nodeValue.trim();
                if (t.length > 1 && /[A-Za-z]/.test(t) && !/^[\d\s.,:%/()+-]+$/.test(t)) (window.__bnMissing ||= new Set()).add(t);
            }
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
