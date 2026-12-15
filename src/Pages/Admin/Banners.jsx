import React, { useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { BannerView } from "../../Components/BannerSlider";
import { Badge, DataTable, ErrorBox, Field, Page, Spinner, act, useDocTitle } from "../../Components/Ui";
import { errMsg, date } from "../../utils/format";
import { fileToUploadBase64 } from "../../utils/image";

const EMPTY = { title: "", description: "", theme: "green", bgColor: "#0b8043", textColor: "#ffffff", ctaText: "", ctaLink: "", desktopImageUrl: "", mobileImageUrl: "", startsAt: "", endsAt: "", status: "inactive" };
const toInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

const BannerForm = ({ api, banner, onDone }) => {
    const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
        defaultValues: banner ? { ...EMPTY, ...banner, startsAt: toInput(banner.startsAt), endsAt: toInput(banner.endsAt) } : EMPTY,
    });
    const [uploading, setUploading] = useState("");
    const v = watch();

    const upload = async (field, file) => {
        if (!file) return;
        setUploading(field);
        try {
            const image = await fileToUploadBase64(file, field === "mobileImageUrl" ? 900 : 1920);
            const r = await api.post("/uploads/banner", { image, name: file.name.replace(/\.[^.]+$/, "") });
            setValue(field, r.data.url, { shouldDirty: true });
            toast.success("Picture uploaded");
        } catch (e) {
            toast.error(errMsg(e));
        } finally {
            setUploading("");
        }
    };

    const save = async (form) => {
        const body = {
            title: form.title, description: form.description, theme: form.theme, ctaText: form.ctaText, ctaLink: form.ctaLink,
            desktopImageUrl: form.desktopImageUrl, mobileImageUrl: form.mobileImageUrl, status: form.status,
            ...(form.theme === "custom" && { bgColor: form.bgColor, textColor: form.textColor }),
            startsAt: form.startsAt ? new Date(form.startsAt) : null,
            endsAt: form.endsAt ? new Date(`${form.endsAt}T23:59:59`) : null,
        };
        const ok = await act(() => (banner ? api.patch(`/banners/${banner._id}`, body) : api.post("/banners", body)).then((r) => r.data), "Banner saved");
        if (ok) onDone();
    };

    return (
        <form onSubmit={handleSubmit(save)} className="bg-base-100 p-3 rounded-box grid gap-3 lg:grid-cols-2">
            <div className="grid gap-2 content-start">
                <Field label="Heading" error={errors.title?.message}>
                    <input className="input input-bordered w-full" {...register("title", { maxLength: { value: 120, message: "Too long" } })} />
                </Field>
                <Field label="Description">
                    <textarea className="textarea textarea-bordered w-full" rows={2} {...register("description")} />
                </Field>
                <div className="grid grid-cols-2 gap-2">
                    <Field label="Button text"><input className="input input-bordered w-full" {...register("ctaText")} /></Field>
                    <Field label="Button link (/books or https://…)"><input className="input input-bordered w-full" {...register("ctaLink")} /></Field>
                </div>
                <div className="grid grid-cols-2 gap-2">
                    <Field label="Theme">
                        <select className="select select-bordered w-full" {...register("theme")}>
                            <option value="green">Green</option><option value="gold">Gold</option><option value="dark">Dark</option><option value="light">Light</option><option value="custom">Custom colours</option>
                        </select>
                    </Field>
                    <Field label="Status">
                        <select className="select select-bordered w-full" {...register("status")}>
                            <option value="inactive">Inactive</option><option value="active">Active</option>
                        </select>
                    </Field>
                </div>
                {v.theme === "custom" && (
                    <div className="grid grid-cols-2 gap-2">
                        <Field label="Background"><input type="color" className="input input-bordered w-full h-11" {...register("bgColor")} /></Field>
                        <Field label="Text colour"><input type="color" className="input input-bordered w-full h-11" {...register("textColor")} /></Field>
                    </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                    <Field label="Show from"><input type="date" className="input input-bordered w-full" {...register("startsAt")} /></Field>
                    <Field label="Show until"><input type="date" className="input input-bordered w-full" {...register("endsAt")} /></Field>
                </div>
                {[["desktopImageUrl", "Desktop / tablet picture (optional)"], ["mobileImageUrl", "Mobile picture (optional)"]].map(([field, label]) => (
                    <div key={field} className="flex items-center gap-2 flex-wrap">
                        <label className="text-sm w-full">{label}</label>
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="file-input file-input-bordered file-input-sm" disabled={!!uploading} onChange={(e) => upload(field, e.target.files?.[0])} />
                        {uploading === field && <span className="loading loading-spinner loading-sm" />}
                        {v[field] && <button type="button" className="btn btn-xs" onClick={() => setValue(field, "", { shouldDirty: true })}>Remove</button>}
                    </div>
                ))}
                <p className="text-xs opacity-60">A banner with no picture is a text banner and needs a heading.</p>
            </div>
            <div className="grid gap-2 content-start">
                <div className="text-sm font-medium">Preview</div>
                <BannerView banner={v} />
                {v.mobileImageUrl && (
                    <div className="max-w-xs"><div className="text-xs opacity-60 mb-1">Mobile picture</div><img src={v.mobileImageUrl} alt="" className="rounded-box w-full" /></div>
                )}
            </div>
            <div className="lg:col-span-2 flex gap-2 justify-end">
                <button type="button" className="btn" onClick={onDone} disabled={isSubmitting}>Cancel</button>
                <button className="btn btn-primary" disabled={isSubmitting || !!uploading}>{isSubmitting ? "Saving…" : "Save banner"}</button>
            </div>
        </form>
    );
};

const Banners = () => {
    useDocTitle("Banners");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const [editing, setEditing] = useState(null);
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["admin-banners"], queryFn: () => api.get("/banners/manage").then((r) => r.data) });
    const reload = () => { qc.invalidateQueries({ queryKey: ["admin-banners"] }); qc.invalidateQueries({ queryKey: ["banners"] }); };

    const toggle = async (b) => {
        if (await act(() => api.patch(`/banners/${b._id}`, { status: b.status === "active" ? "inactive" : "active" }).then((r) => r.data), "Updated")) reload();
    };
    const move = async (index, d) => {
        const ids = data.map((b) => b._id);
        const j = index + d;
        if (j < 0 || j >= ids.length) return;
        [ids[index], ids[j]] = [ids[j], ids[index]];
        if (await act(() => api.patch("/banners/reorder", { ids }).then((r) => r.data), "Order saved")) reload();
    };

    return (
        <Page title="Storefront banners" actions={<button className="btn btn-primary btn-sm" onClick={() => setEditing({})}>Add banner</button>}>
            {editing && <BannerForm api={api} banner={editing._id ? editing : null} onDone={() => { setEditing(null); reload(); }} />}
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <DataTable
                    rows={data}
                    empty="No banners yet. Until you add one, the normal home page slider is shown."
                    columns={[
                        { key: "order", label: "Order", render: (b) => { const i = data.indexOf(b); return (<span className="flex gap-1"><button className="btn btn-xs min-h-8" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>↑</button><button className="btn btn-xs min-h-8" aria-label="Move down" disabled={i === data.length - 1} onClick={() => move(i, 1)}>↓</button></span>); } },
                        { key: "title", label: "Heading", render: (b) => b.title || <span className="opacity-60">(picture only)</span> },
                        { key: "kind", label: "Type", render: (b) => (b.desktopImageUrl ? "Picture" : "Text") },
                        { key: "status", label: "Status", render: (b) => <Badge status={b.live ? "active" : b.status === "active" ? "scheduled" : "inactive"} /> },
                        { key: "when", label: "Schedule", render: (b) => (b.startsAt || b.endsAt ? `${date(b.startsAt) || "…"} – ${date(b.endsAt) || "…"}` : "Always") },
                        { key: "act", label: "", render: (b) => (<div className="flex gap-1"><button className="btn btn-xs min-h-8" onClick={() => setEditing(b)}>Edit</button><button className="btn btn-xs min-h-8" onClick={() => toggle(b)}>{b.status === "active" ? "Deactivate" : "Activate"}</button></div>) },
                    ]}
                />
            )}
        </Page>
    );
};

export default Banners;
