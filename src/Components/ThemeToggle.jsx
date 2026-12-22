import React from "react";
import { FaMoon, FaSun } from "react-icons/fa";
import useMode from "../Hooks/useMode";

// One small round icon button for light / dark (shows the current mode, a tap switches). The same everywhere on the site.
// `compact` and `iconOnly` are accepted so older code keeps working; the design is always this minimal one.
const ThemeToggle = ({ className = "" }) => {
    const { mode, cycle } = useMode();
    const Icon = mode === "dark" ? FaMoon : FaSun;
    return (
        <button type="button" onClick={cycle} className={`btn btn-ghost btn-sm btn-circle ${className}`} aria-label={`${mode === "dark" ? "Dark" : "Light"} mode. Tap to switch`} title={mode === "dark" ? "Dark" : "Light"}>
            <Icon className="text-base" />
        </button>
    );
};

export default ThemeToggle;
