import React, { useEffect, useState } from "react";

let pending = 0;
const listeners = new Set();
const notify = () => {
    document.documentElement.classList.toggle("is-saving", pending > 0);
    listeners.forEach((fn) => fn(pending));
};
export const beginSaving = () => {
    pending += 1;
    notify();
};
export const endSaving = () => {
    pending = Math.max(0, pending - 1);
    notify();
};

// thin progress line at the top of the screen while any save/update/delete is running
const SavingBar = () => {
    const [count, setCount] = useState(pending);
    useEffect(() => {
        listeners.add(setCount);
        return () => listeners.delete(setCount);
    }, []);
    return count > 0 ? <div className="saving-bar" role="progressbar" aria-label="Saving" /> : null;
};

export default SavingBar;
