import React from "react";
import { FaLanguage } from "react-icons/fa";
import useLang from "../Hooks/useLang";

// English | বাংলা switch for the whole admin panel (the choice is remembered on this device).
// compact: small "EN | BN" buttons that fit on one line with the colour-mode buttons.
const LangToggle = ({ className = "", compact = false }) => {
    const { lang, setLang } = useLang();
    if (compact) {
        return (
            <div className={`join ${className}`} role="group" aria-label="Language">
                <button type="button" title="English" aria-pressed={lang === "en"} className={`join-item btn btn-sm px-3 ${lang === "en" ? "btn-primary" : ""}`} onClick={() => setLang("en")}>EN</button>
                <button type="button" title="বাংলা" aria-pressed={lang === "bn"} className={`join-item btn btn-sm px-3 ${lang === "bn" ? "btn-primary" : ""}`} onClick={() => setLang("bn")}>BN</button>
            </div>
        );
    }
    return (
        <div className={`join ${className}`} role="group" aria-label="Language">
            <span className="join-item btn btn-sm btn-ghost pointer-events-none px-2"><FaLanguage className="text-xl text-primary" /></span>
            <button type="button" aria-pressed={lang === "en"} className={`join-item btn btn-sm flex-1 ${lang === "en" ? "btn-primary" : ""}`} onClick={() => setLang("en")}>English</button>
            <button type="button" aria-pressed={lang === "bn"} className={`join-item btn btn-sm flex-1 ${lang === "bn" ? "btn-primary" : ""}`} onClick={() => setLang("bn")}>বাংলা</button>
        </div>
    );
};

export default LangToggle;
