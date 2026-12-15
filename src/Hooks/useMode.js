import { useEffect, useState } from "react";
import { getMode, setMode } from "../utils/mode";

const useMode = () => {
    const [mode, setLocal] = useState(getMode);
    useEffect(() => {
        const sync = () => setLocal(getMode());
        window.addEventListener("ihp:mode", sync);
        window.addEventListener("storage", sync); // another tab changed it
        return () => { window.removeEventListener("ihp:mode", sync); window.removeEventListener("storage", sync); };
    }, []);
    return { mode, dark: mode === "dark", setMode, cycle: () => setMode(mode === "dark" ? "light" : "dark") };
};

export default useMode;
