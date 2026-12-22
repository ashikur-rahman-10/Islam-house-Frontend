import React from "react";
import useLang from "../Hooks/useLang";

// One small text button: shows the OTHER language ("বাংলা" while English is on, "EN" while Bangla is on) and switches to it.
// The same everywhere on the site; the choice is remembered on this device.
const LangToggle = ({ className = "" }) => {
    const { lang, setLang } = useLang();
    return (
        <button type="button" className={`btn btn-ghost btn-sm px-2 font-semibold ${className}`} aria-label="Language" title={lang === "en" ? "বাংলা" : "English"} onClick={() => setLang(lang === "en" ? "bn" : "en")}>
            {lang === "en" ? "বাংলা" : "EN"}
        </button>
    );
};

export default LangToggle;
