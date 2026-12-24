import React, { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { FaDownload, FaFileExcel, FaTimes } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useSite from "../../Hooks/useSite";
import { act } from "../Ui";
import { money } from "../../utils/format";

const TONE = { new: "badge-success", duplicate: "badge-warning", error: "badge-error" };
const TEXT = { new: "Ready", duplicate: "Skipped", error: "Problem" };

const toBase64 = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = () => reject(new Error("Could not read the file"));
        reader.readAsDataURL(file);
    });

// Excel bulk entry (Super Admin): choose a file -> check it -> save the good rows.
const BulkImport = ({ onClose, onImported }) => {
    const api = useAxiosSecure();
    const { L } = useSite();
    const [file, setFile] = useState("");
    const [result, setResult] = useState(null);
    const { register, handleSubmit, getValues, formState: { errors, isSubmitting } } = useForm({ defaultValues: { publish: true } });

    const send = (data, commit) =>
        api.post("/books/import", { file: data, commit, publish: !!getValues("publish") }, { timeout: 120000 }).then((r) => r.data);

    const check = async ({ files }) => {
        const picked = files[0];
        if (!/\.xlsx$/i.test(picked.name)) return toast.error("Choose an .xlsx file");
        if (picked.size > 3 * 1024 * 1024) return toast.error("The file is larger than 3 MB. Split it into smaller files.");
        const data = await toBase64(picked);
        const preview = await act(() => send(data, false), "File checked");
        setFile(preview ? data : "");
        setResult(preview);
        return preview;
    };

    const save = async () => {
        const done = await act(() => send(file, true), "Saved");
        if (!done) return;
        setResult(done);
        setFile("");
        onImported();
    };

    const names = result ? [
        [L.creators, result.newNames.authors], [L.translators, result.newNames.translators],
        [L.categories, result.newNames.categories], [L.publisher, result.newNames.publishers],
    ].filter(([, list]) => list.length) : [];

    return (
        <section className="bg-base-100 rounded-box p-4 grid gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg flex items-center gap-2">
                    <FaFileExcel className="text-success" /> Add many from Excel
                </h2>
                <button type="button" className="btn btn-sm btn-ghost btn-square" aria-label="Close" onClick={onClose}>
                    <FaTimes />
                </button>
            </div>
            <p className="text-sm opacity-70">
                Fill the format, one {L.itemLower} per row. Separate several names with a comma. New writers, translators, categories and
                publishers are added automatically. Stock quantity is not part of this file.
            </p>
            <a href="/book-entry-format.xlsx" download className="btn btn-sm btn-outline w-fit">
                <FaDownload /> Download the Excel format
            </a>

            <form onSubmit={handleSubmit(check)} className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                <input
                    type="file" accept=".xlsx" aria-label="Excel file" className="file-input file-input-bordered w-full"
                    {...register("files", { validate: (v) => v?.length > 0 || "Choose a file", onChange: () => { setResult(null); setFile(""); } })}
                />
                <button className="btn allow-while-saving" disabled={isSubmitting}>{isSubmitting ? "Checking…" : "Check file"}</button>
                {errors.files && <span className="text-error text-xs" role="alert">{errors.files.message}</span>}
                <label className="label cursor-pointer justify-start gap-2 sm:col-span-2">
                    <input type="checkbox" className="checkbox" {...register("publish")} /> Show them on the website
                </label>
            </form>

            {result && (
                <>
                    <div role="status" className={`alert ${result.committed ? "alert-success" : "alert-info"}`}>
                        <span>
                            {result.committed
                                ? `${result.summary.created} saved. ${result.summary.duplicates} skipped, ${result.summary.errors} with problems.`
                                : `${result.summary.ready} ready to save, ${result.summary.duplicates} will be skipped, ${result.summary.errors} with problems (of ${result.summary.total} rows).`}
                        </span>
                    </div>
                    {names.length > 0 && (
                        <div className="grid gap-1 text-sm">
                            <b>{result.committed ? "Names added" : "New names that will be added"}</b>
                            {names.map(([label, list]) => (
                                <p key={label} className="break-words"><span className="opacity-60">{label} ({list.length}):</span> {list.join(", ")}</p>
                            ))}
                        </div>
                    )}
                    <ul className="max-h-96 overflow-y-auto divide-y divide-base-300 border border-base-300 rounded-box">
                        {result.rows.map((r) => (
                            <li key={r.row} className="p-2 grid gap-1 text-sm">
                                <div className="flex items-start gap-2">
                                    <span className="opacity-60 shrink-0">Row {r.row}</span>
                                    <span className="flex-1 min-w-0 break-words font-semibold">{r.title || "(no title)"}</span>
                                    {r.sellingPrice != null && <span className="shrink-0">MRP {money(r.sellingPrice)}</span>}
                                    <span className={`badge badge-sm shrink-0 ${TONE[r.status]}`}>{result.committed && r.status === "new" ? "Saved" : TEXT[r.status]}</span>
                                </div>
                                {[r.authors, r.categories].some(Boolean) && <span className="opacity-60 break-words">{[r.authors, r.categories].filter(Boolean).join(" | ")}</span>}
                                {r.errors.map((e) => <span key={e} className="text-error">{e}</span>)}
                                {r.warnings.map((w) => <span key={w} className="opacity-70">{w}</span>)}
                            </li>
                        ))}
                    </ul>
                    {!result.committed && result.summary.ready > 0 && (
                        <button type="button" className="btn btn-primary" onClick={save}>Save {result.summary.ready} {result.summary.ready === 1 ? L.itemLower : L.items.toLowerCase()}</button>
                    )}
                </>
            )}
        </section>
    );
};

export default BulkImport;
