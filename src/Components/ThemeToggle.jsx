import React from "react";
import { FaMoon, FaSun } from "react-icons/fa";
import useMode from "../Hooks/useMode";

// Two clear choices, each with a big icon and its name. The active one is highlighted.
// On a narrow phone screen (compact) it is one button that shows the current mode and flips it.
const ThemeToggle = ({ compact = false, iconOnly = false, className = "" }) => {
    const { mode, setMode, cycle } = useMode();
    if (compact) {
        const Icon = mode === "dark" ? FaMoon : FaSun;
        return (
            <button type="button" onClick={cycle} className={`btn btn-sm gap-2 ${className}`} aria-label={`${mode === "dark" ? "Dark" : "Light"} mode. Tap to switch`}>
                <Icon className="text-xl" /> {!iconOnly && <span className="font-medium">{mode === "dark" ? "Dark" : "Light"}</span>}
            </button>
        );
    }
    const base = "btn btn-sm join-item gap-2 px-3";
    return (
        <div className={`join ${className}`} role="group" aria-label="Colour mode">
            <button type="button" className={`${base} ${mode === "light" ? "btn-primary" : "btn-ghost border border-base-300"}`} aria-pressed={mode === "light"} aria-label="Light" title="Light" onClick={() => setMode("light")}>
                <FaSun className="text-xl" /> {!iconOnly && <span className="font-medium">Light</span>}
            </button>
            <button type="button" className={`${base} ${mode === "dark" ? "btn-primary" : "btn-ghost border border-base-300"}`} aria-pressed={mode === "dark"} aria-label="Dark" title="Dark" onClick={() => setMode("dark")}>
                <FaMoon className="text-xl" /> {!iconOnly && <span className="font-medium">Dark</span>}
            </button>
        </div>
    );
};

export default ThemeToggle;
