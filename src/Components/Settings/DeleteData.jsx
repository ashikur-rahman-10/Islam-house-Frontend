import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { reauthenticateWithPopup } from "firebase/auth";
import { FaExclamationTriangle, FaTrash } from "react-icons/fa";
import { auth, googleProvider } from "../../firebase/firebase.config";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { ErrorBox, Field, Spinner, act, confirm } from "../Ui";

// Super Admin only: tick the parts to delete. Parts that depend on a ticked one are ticked with it.
const DeleteData = () => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const [picked, setPicked] = useState([]); // what the person ticked
    const [done, setDone] = useState(null);
    const { register, handleSubmit, reset, watch, formState: { isSubmitting } } = useForm({ defaultValues: { phrase: "", password: "", saved: false } });
    const q = useQuery({ queryKey: ["delete-options"], queryFn: () => api.get("/backup/delete-options").then((r) => r.data) });
    if (q.isLoading) return <Spinner />;
    if (q.error) return <ErrorBox error={q.error} retry={q.refetch} />;

    const { parts, confirmWith } = q.data;
    const google = confirmWith === "google";
    const byId = Object.fromEntries(parts.map((p) => [p.id, p]));
    const all = new Set();
    const include = (id) => {
        if (all.has(id)) return;
        all.add(id);
        byId[id].needs.forEach(include);
    };
    picked.forEach(include);
    const chosen = parts.filter((p) => all.has(p.id));
    const requiredBy = (id) => chosen.find((p) => p.needs.includes(id));
    const toggle = (id) => {
        setDone(null);
        setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
    };
    const [phrase, password, saved] = watch(["phrase", "password", "saved"]);
    const ready = chosen.length > 0 && saved && phrase === "DELETE" && (google || !!password);

    const submit = async (v) => {
        // Google sign-in has to be the first thing after the click, or the browser blocks its window
        let proof = { password: v.password };
        if (google) {
            proof = await act(async () => {
                await reauthenticateWithPopup(auth.currentUser, googleProvider);
                return { reauthToken: await auth.currentUser.getIdToken(true) };
            }, "Confirmed");
            if (!proof) return;
        } else if (!(await confirm("Delete the chosen data?", "This cannot be undone.", "Yes, delete"))) return;
        const r = await act(() => api.post("/backup/delete", { parts: chosen.map((p) => p.id), confirm: v.phrase, ...proof }, { timeout: 120000 }).then((x) => x.data), "Deleted");
        if (!r) return;
        setDone(Object.values(r.deleted).reduce((t, n) => t + n, 0));
        setPicked([]);
        reset();
        qc.invalidateQueries();
    };

    return (
        <section className="bg-base-100 rounded-box p-4 grid gap-3 max-w-3xl border border-error">
            <h2 className="text-lg text-error">Delete part of the data</h2>
            <p className="text-sm opacity-80">
                Only the ticked parts are deleted. Staff accounts, settings, permission presets and the audit log always stay.
                Download a backup first from the Data backup tab: this cannot be undone.
            </p>

            <ul className="grid gap-2">
                {parts.map((p) => {
                    const by = requiredBy(p.id);
                    return (
                        <li key={p.id} className={`rounded-box border p-3 ${all.has(p.id) ? "border-error bg-error/5" : "border-base-300"}`}>
                            <label className="flex items-start gap-3 cursor-pointer min-w-0">
                                <input type="checkbox" className="checkbox checkbox-error mt-0.5" checked={all.has(p.id)} disabled={!!by} onChange={() => toggle(p.id)} />
                                <span className="grid gap-1 min-w-0">
                                    <span className="font-semibold">{p.label} <span className="opacity-60">({p.count})</span></span>
                                    {all.has(p.id) && p.note && <span className="text-sm opacity-80">{p.note}</span>}
                                    {by && <span className="text-sm text-error">Deleted together with: {by.label}</span>}
                                </span>
                            </label>
                        </li>
                    );
                })}
            </ul>

            <form onSubmit={handleSubmit(submit)} className="grid gap-3">
                {chosen.length > 0 && (
                    <div role="alert" className="alert alert-warning">
                        <FaExclamationTriangle />
                        <span>{chosen.length} part(s) will be deleted, {chosen.reduce((t, p) => t + p.count, 0)} records.</span>
                    </div>
                )}
                <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" className="checkbox" {...register("saved")} />
                    <span className="text-sm">I have downloaded a backup</span>
                </label>
                <Field label="Type DELETE to confirm">
                    <input className="input input-bordered w-full max-w-xs" autoComplete="off" {...register("phrase")} />
                </Field>
                {google ? (
                    <p className="text-sm opacity-80">You sign in with Google, so Google will ask you to confirm once more.</p>
                ) : (
                    <Field label="Your password">
                        <input type="password" className="input input-bordered w-full max-w-xs" autoComplete="current-password" {...register("password")} />
                    </Field>
                )}
                <LoadingButton className="btn btn-error w-fit" loading={isSubmitting} loadingText="Deleting…" disabled={!ready || isSubmitting}>
                    <FaTrash /> Delete selected
                </LoadingButton>
            </form>
            {done !== null && <p role="status" className="text-sm text-success">Done. {done} records were deleted.</p>}
        </section>
    );
};

export default DeleteData;
