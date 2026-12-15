import React, { useEffect, useRef, useState } from "react";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { act } from "../Ui";
import { PRESET_COLORS, applyTheme, contrast, isHex, readableOn } from "../../utils/theme";
import { DEFAULT_THEME } from "../../utils/siteConfig";

const RADIUS = [["soft", "Soft corners"], ["round", "Very round"], ["sharp", "Square"]];

// Settings -> Appearance: pick the colours and corner style; the whole page changes while you pick (live preview).
const AppearanceSettings = ({ settings, onSaved }) => {
    const api = useAxiosSecure();
    const saved = { ...DEFAULT_THEME, ...settings.theme };
    const [theme, setTheme] = useState(saved);
    const [busy, setBusy] = useState(false);
    const savedRef = useRef(saved);
    savedRef.current = saved;

    useEffect(() => {
        applyTheme(theme, undefined, document.documentElement.getAttribute("data-theme") === "islamhouse-dark"); // live preview
    }, [theme]);
    // leaving this screen without saving puts the saved colours back
    useEffect(() => () => applyTheme(savedRef.current), []);

    const set = (k, v) => setTheme((t) => ({ ...t, [k]: v }));
    const valid = isHex(theme.primary) && isHex(theme.accent);
    const ratio = valid ? contrast(theme.primary, readableOn(theme.primary)) : 0;
    const dirty = JSON.stringify(theme) !== JSON.stringify(saved);

    const save = async () => {
        setBusy(true);
        const ok = await act(() => api.patch("/settings", { theme }).then((r) => r.data), "Appearance saved");
        setBusy(false);
        if (ok) onSaved();
    };

    return (
        <div className="space-y-4">
            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-4">
                <div>
                    <h2 className="font-bold text-primary mb-2">Main colour</h2>
                    <div className="flex flex-wrap gap-2 items-center">
                        {PRESET_COLORS.map((c) => (
                            <button key={c.hex} type="button" title={c.name} aria-label={`${c.name} ${c.hex}`} onClick={() => set("primary", c.hex)}
                                className={`w-9 h-9 rounded-full border-2 ${theme.primary.toLowerCase() === c.hex ? "border-base-content scale-110" : "border-transparent"}`} style={{ backgroundColor: c.hex }} />
                        ))}
                        <label className="flex items-center gap-2 ml-2 text-sm">Custom
                            <input type="color" value={isHex(theme.primary) ? theme.primary : "#0b8043"} onChange={(e) => set("primary", e.target.value)} className="w-10 h-9 p-0 border-0 bg-transparent cursor-pointer" aria-label="Custom main colour" />
                        </label>
                        <input className="input input-bordered input-sm w-28 font-mono" value={theme.primary} onChange={(e) => set("primary", e.target.value)} aria-label="Main colour code" maxLength={7} />
                    </div>
                    {!valid && <p className="text-error text-sm mt-1">Use a colour code like #0b8043</p>}
                    {valid && ratio < 4.5 && <p className="text-warning text-sm mt-1">Text on buttons may be hard to read with this colour. Pick a deeper colour.</p>}
                </div>
                <div className="flex flex-wrap gap-6 items-center">
                    <label className="flex items-center gap-2 text-sm">Highlight colour (offers, badges)
                        <input type="color" value={isHex(theme.accent) ? theme.accent : "#f0bb3b"} onChange={(e) => set("accent", e.target.value)} className="w-10 h-9 p-0 border-0 bg-transparent cursor-pointer" aria-label="Highlight colour" />
                    </label>
                    <div className="flex flex-wrap gap-3 text-sm items-center">Corners:
                        {RADIUS.map(([v, l]) => (
                            <label key={v} className="flex items-center gap-1 cursor-pointer"><input type="radio" name="radius" className="radio radio-sm radio-primary" checked={theme.radius === v} onChange={() => set("radius", v)} />{l}</label>
                        ))}
                    </div>
                </div>
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <h2 className="font-bold text-primary">Preview</h2>
                <div className="flex flex-wrap gap-2 items-center">
                    <button type="button" className="btn btn-primary btn-sm">Primary button</button>
                    <button type="button" className="btn btn-outline btn-primary btn-sm">Outline</button>
                    <button type="button" className="btn btn-accent btn-sm">Offer</button>
                    <span className="badge badge-primary">Badge</span>
                    <span className="badge badge-accent">-20%</span>
                    <a className="link link-primary" href="#preview" onClick={(e) => e.preventDefault()}>A link</a>
                </div>
                <div className="rounded-box p-4 bg-gradient-to-r from-primary to-neutral text-primary-content">Banner / header strip</div>
                <div className="rounded-box p-3 bg-base-200 border border-base-300">Page background and cards use soft tints of the main colour.</div>
            </div>

            <div className="flex flex-wrap gap-2">
                <LoadingButton loading={busy} loadingText="Saving…" disabled={!valid || !dirty} onClick={save}>Save appearance</LoadingButton>
                <button type="button" className="btn btn-outline" disabled={busy} onClick={() => setTheme(DEFAULT_THEME)}>Reset to default green</button>
                {dirty && <span className="text-sm opacity-70 self-center">Not saved yet - this is only a preview.</span>}
            </div>
        </div>
    );
};

export default AppearanceSettings;
