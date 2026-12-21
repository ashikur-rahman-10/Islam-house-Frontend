import React, { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { reauthenticateWithPopup } from "firebase/auth";
import toast from "react-hot-toast";
import { auth, googleProvider } from "../../firebase/firebase.config";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { tr } from "../../Providers/LangProvider";
import { errMsg } from "../../utils/format";

const CHUNK_BYTES = 2_000_000; // restore pieces stay small enough for any host
const stamp = () => new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");

// Super Admin only: save everything to a .json file, restore from one, or wipe the business data.
const DataBackup = () => {
    const api = useAxiosSecure();
    const fileRef = useRef(null);
    const [progress, setProgress] = useState(null); // { label, value, max }
    const [busy, setBusy] = useState(false);
    const [file, setFile] = useState(null); // { name, backup, counts }
    const [restoreForm, setRestoreForm] = useState({ confirm: "", password: "" });
    const [clearForm, setClearForm] = useState({ confirm: "", password: "", saved: false });
    const [cleared, setCleared] = useState(null);
    // an employee confirms with the password; someone who signs in with Google confirms with a fresh Google sign-in
    const ov = useQuery({ queryKey: ["backup-overview"], queryFn: () => api.get("/backup/overview").then((r) => r.data) });
    const google = ov.data?.confirmWith === "google";
    const [sel, setSel] = useState(null); // ids of the groups to back up (null = not chosen yet = everything)
    const groups = ov.data?.groups || [];
    const chosen = sel || new Set(groups.map((g) => g.id));
    const allChosen = groups.length > 0 && groups.every((g) => chosen.has(g.id));
    const toggle = (id) => {
        const next = new Set(chosen);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSel(next);
    };
    const proof = async (password) => {
        if (!google) return { password };
        const u = auth.currentUser;
        if (!u) throw new Error("Please sign in again");
        await reauthenticateWithPopup(u, googleProvider); // opens Google; must be the first thing after the click
        return { reauthToken: await u.getIdToken(true) };
    };

    // ---------- download ----------
    const download = async () => {
        setBusy(true);
        try {
            const o = (await api.get("/backup/overview")).data;
            const picked = o.groups.filter((g) => chosen.has(g.id));
            const collections = picked.flatMap((g) => g.collections.map((name) => ({ name, count: o.collections.find((c) => c.name === name)?.count || 0 })));
            const pieces = [`{"format":"ihp-backup","version":1,"createdAt":${JSON.stringify(new Date().toISOString())},"groups":${JSON.stringify(picked.map((g) => g.id))},"collections":{`];
            const total = collections.reduce((t, c) => t + c.count, 0);
            let done = 0;
            for (let i = 0; i < collections.length; i += 1) {
                const { name } = collections[i];
                pieces.push(`${i ? "," : ""}${JSON.stringify(name)}:[`);
                let skip = 0;
                let first = true;
                for (;;) {
                    setProgress({ label: `${name}`, value: done, max: total });
                    const r = (await api.get(`/backup/export/${name}`, { params: { skip } })).data;
                    if (r.docs.length) pieces.push((first ? "" : ",") + r.docs.map((d) => JSON.stringify(d)).join(","));
                    first = first && !r.docs.length;
                    done += r.docs.length;
                    skip = r.next;
                    if (r.done) break;
                }
                pieces.push("]");
            }
            pieces.push("}}");
            const url = URL.createObjectURL(new Blob(pieces, { type: "application/json" }));
            const a = document.createElement("a");
            a.href = url;
            a.download = `backup-${allChosen ? "all" : "partial"}-${stamp()}.json`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 5000);
            toast.success(tr("Backup file saved"));
        } catch (e) {
            toast.error(tr(errMsg(e)));
        } finally {
            setBusy(false);
            setProgress(null);
        }
    };

    // ---------- restore ----------
    const pick = async (e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (!f) return;
        try {
            const backup = JSON.parse(await f.text());
            if (backup?.format !== "ihp-backup" || !backup.collections || typeof backup.collections !== "object") throw new Error("This is not a backup file made by this system");
            setFile({ name: f.name, backup, counts: Object.fromEntries(Object.entries(backup.collections).map(([k, v]) => [k, v.length])) });
        } catch (err) {
            setFile(null);
            toast.error(tr(err.message.startsWith("This is not") ? err.message : "Could not read this file"));
        }
    };

    const post = async (url, body) => {
        for (let attempt = 0; ; attempt += 1) {
            try {
                return (await api.post(url, body)).data;
            } catch (e) {
                if (attempt >= 2 || (e.response && e.response.status < 500)) throw e; // a dropped connection is tried again
            }
        }
    };

    const restore = async (e) => {
        e.preventDefault();
        if (!file || busy) return;
        setBusy(true);
        try {
            await post("/backup/restore/start", { confirm: restoreForm.confirm, collections: Object.keys(file.backup.collections), ...(await proof(restoreForm.password)) });
            // accounts go last-but-one is not needed: they are replaced in place, so you stay signed in during the restore
            const entries = Object.entries(file.backup.collections);
            const total = entries.reduce((t, [, d]) => t + d.length, 0);
            let done = 0;
            for (const [name, docs] of entries) {
                let batch = [];
                let bytes = 0;
                const flush = async () => {
                    if (!batch.length) return;
                    await post("/backup/restore/chunk", { collection: name, docs: batch });
                    done += batch.length;
                    setProgress({ label: name, value: done, max: total });
                    batch = [];
                    bytes = 0;
                };
                for (const d of docs) {
                    const size = JSON.stringify(d).length;
                    if (batch.length && bytes + size > CHUNK_BYTES) await flush();
                    batch.push(d);
                    bytes += size;
                }
                await flush();
            }
            await post("/backup/restore/finish", { counts: file.counts, ...(file.backup.collections.users && { userIds: file.backup.collections.users.map((u) => u._id) }) });
            toast.success(tr("Data restored. Please sign in again."));
            setTimeout(() => window.location.assign("/"), 1500);
        } catch (err) {
            toast.error(tr(errMsg(err)));
            setBusy(false);
            setProgress(null);
        }
    };

    // ---------- clear ----------
    const clearAll = async (e) => {
        e.preventDefault();
        if (busy) return;
        setBusy(true);
        try {
            const r = await post("/backup/clear", { confirm: clearForm.confirm, ...(await proof(clearForm.password)) });
            setCleared(r.deleted);
            setClearForm({ confirm: "", password: "", saved: false });
            toast.success(tr("All data cleared"));
        } catch (err) {
            toast.error(tr(errMsg(err)));
        } finally {
            setBusy(false);
        }
    };

    const total = file ? Object.values(file.counts).reduce((t, n) => t + n, 0) : 0;
    return (
        <div className="space-y-4 max-w-3xl">
            {progress && (
                <div className="bg-base-100 rounded-box p-3">
                    <div className="text-sm mb-1">{progress.label} … {progress.value} / {progress.max}</div>
                    <progress className="progress progress-primary w-full" value={progress.value} max={progress.max || 1} />
                </div>
            )}

            <section className="bg-base-100 rounded-box p-4 space-y-2">
                <h2 className="font-bold text-lg">1. Back up (download a .json file)</h2>
                <p className="text-sm opacity-80">Saves every record: books, sales, customers, suppliers, payments, expenses, accounts, settings and staff accounts. Keep the file private, because it also holds staff password hashes. It is safe to do this at any time.</p>
                <div className="rounded-box bg-base-200 p-3 space-y-1">
                    <div className="text-sm font-medium">What to back up</div>
                    <label className="flex items-center gap-2 cursor-pointer min-h-9">
                        <input type="checkbox" className="checkbox checkbox-sm" checked={allChosen} onChange={() => setSel(allChosen ? new Set() : new Set(groups.map((g) => g.id)))} />
                        <span className="font-semibold">All data</span>
                    </label>
                    <div className="grid sm:grid-cols-2 gap-x-4">
                        {groups.map((g) => (
                            <label key={g.id} className="flex items-center gap-2 cursor-pointer min-h-9">
                                <input type="checkbox" className="checkbox checkbox-sm" checked={chosen.has(g.id)} onChange={() => toggle(g.id)} />
                                <span className="text-sm">{g.label} <span className="opacity-60">({g.count})</span></span>
                            </label>
                        ))}
                    </div>
                </div>
                <LoadingButton className="btn btn-primary btn-sm" loading={busy && !!progress && !file} loadingText="Saving…" disabled={busy || !chosen.size} onClick={download} type="button">{allChosen ? "Download backup (all data)" : "Download backup (selected)"}</LoadingButton>
            </section>

            <section className="bg-base-100 rounded-box p-4 space-y-3">
                <h2 className="font-bold text-lg">2. Restore from a backup file</h2>
                <p className="text-sm opacity-80">Replaces ALL current data with the file&apos;s data. Everyone is signed out afterwards. Sign in with an account that exists in the backup.</p>
                <input ref={fileRef} type="file" accept=".json,application/json" className="file-input file-input-bordered file-input-sm" onChange={pick} disabled={busy} />
                {file && (
                    <form onSubmit={restore} className="space-y-3">
                        <div className="text-sm bg-base-200 rounded-box p-3">
                            <div className="font-semibold">{file.name}</div>
                            <div>{`Saved on ${file.backup.createdAt ? new Date(file.backup.createdAt).toLocaleString() : "an unknown date"} · ${total} records in ${Object.keys(file.counts).length} groups`}</div>
                            <div className="text-xs mt-2 font-medium">This file will replace:</div>
                            <ul className="text-xs list-disc ml-5">
                                {groups.filter((g) => g.collections.some((c) => c in file.counts)).map((g) => <li key={g.id}>{`${g.label}: ${g.collections.reduce((t, c) => t + (file.counts[c] || 0), 0)} records`}</li>)}
                            </ul>
                            {groups.some((g) => !g.collections.some((c) => c in file.counts)) && (
                                <div className="text-xs mt-2 opacity-80">{`Not in this file, so they stay as they are: ${groups.filter((g) => !g.collections.some((c) => c in file.counts)).map((g) => g.label).join(", ")}`}</div>
                            )}
                        </div>
                        <label className="flex flex-col gap-1">
                            <span className="text-sm font-medium">Type RESTORE to confirm</span>
                            <input className="input input-bordered input-sm w-full max-w-xs" autoComplete="off" value={restoreForm.confirm} onChange={(e) => setRestoreForm({ ...restoreForm, confirm: e.target.value })} />
                        </label>
                        {google ? <p className="text-sm opacity-80">You sign in with Google, so Google will ask you to confirm once more when you press the button.</p> : (
                        <label className="flex flex-col gap-1">
                            <span className="text-sm font-medium">Your password</span>
                            <input type="password" className="input input-bordered input-sm w-full max-w-xs" autoComplete="current-password" value={restoreForm.password} onChange={(e) => setRestoreForm({ ...restoreForm, password: e.target.value })} />
                        </label>
                        )}
                        <LoadingButton className="btn btn-warning btn-sm" loading={busy} loadingText="Restoring…" disabled={busy || !ov.data || restoreForm.confirm !== "RESTORE" || (!google && !restoreForm.password)}>Restore now</LoadingButton>
                    </form>
                )}
            </section>

            <section className="bg-base-100 rounded-box p-4 space-y-3 border border-error">
                <h2 className="font-bold text-lg text-error">3. Clear all data</h2>
                <p className="text-sm opacity-80">Deletes every sale, invoice, product, customer, supplier, payment, expense, stock record and number counter, so you can start fresh. Kept: staff accounts, settings, permission presets and the audit log. Payment accounts stay but start from zero. This cannot be undone.</p>
                <form onSubmit={clearAll} className="space-y-3">
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="checkbox checkbox-sm" checked={clearForm.saved} onChange={(e) => setClearForm({ ...clearForm, saved: e.target.checked })} />
                        <span className="text-sm">I have downloaded a backup and I want to delete everything</span>
                    </label>
                    <label className="flex flex-col gap-1">
                        <span className="text-sm font-medium">Type DELETE ALL DATA to confirm</span>
                        <input className="input input-bordered input-sm w-full max-w-xs" autoComplete="off" value={clearForm.confirm} onChange={(e) => setClearForm({ ...clearForm, confirm: e.target.value })} />
                    </label>
                    {google ? <p className="text-sm opacity-80">You sign in with Google, so Google will ask you to confirm once more when you press the button.</p> : (
                    <label className="flex flex-col gap-1">
                        <span className="text-sm font-medium">Your password</span>
                        <input type="password" className="input input-bordered input-sm w-full max-w-xs" autoComplete="current-password" value={clearForm.password} onChange={(e) => setClearForm({ ...clearForm, password: e.target.value })} />
                    </label>
                    )}
                    <LoadingButton className="btn btn-error btn-sm" loading={busy && !progress} loadingText="Deleting…" disabled={busy || !ov.data || !clearForm.saved || clearForm.confirm !== "DELETE ALL DATA" || (!google && !clearForm.password)}>Delete all data</LoadingButton>
                </form>
                {cleared && <p className="text-sm text-success">{`Done. ${Object.values(cleared).reduce((t, n) => t + n, 0)} records were deleted.`}</p>}
            </section>
        </div>
    );
};

export default DataBackup;
