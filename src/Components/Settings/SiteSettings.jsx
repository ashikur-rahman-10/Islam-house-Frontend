import React, { useEffect } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { Field, act } from "../Ui";

const ICONS = [["cod", "Cash / payment"], ["shield", "Genuine / shield"], ["truck", "Delivery"], ["return", "Returns"], ["tag", "Offer tag"], ["star", "Star"]];
const pick = (site) => ({
    tagline: site?.tagline || "",
    footerAbout: site?.footerAbout || "",
    slides: (site?.slides || []).map((s) => ({ title: s.title, text: s.text || "", cta: s.cta || "", to: s.to || "" })),
    features: (site?.features || []).map((f) => ({ icon: f.icon, title: f.title, text: f.text || "" })),
});

// Settings -> Site content: the words on the home page and footer.
const SiteSettings = ({ settings, onSaved }) => {
    const api = useAxiosSecure();
    const {
        register,
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: pick(settings.site) });
    const slides = useFieldArray({ control, name: "slides" });
    const features = useFieldArray({ control, name: "features" });
    useEffect(() => {
        reset(pick(settings.site));
    }, [settings.site, reset]);

    const submit = async (v) => {
        const body = {
            site: {
                tagline: v.tagline,
                footerAbout: v.footerAbout,
                slides: v.slides.map((s) => ({ title: s.title, text: s.text, cta: s.cta, to: s.to })),
                features: v.features.map((f) => ({ icon: f.icon, title: f.title, text: f.text })),
            },
        };
        if (await act(() => api.patch("/settings", body).then((r) => r.data), "Site content saved")) onSaved();
    };

    return (
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
            <div className="bg-base-100 border border-base-300 rounded-box p-4 grid md:grid-cols-2 gap-3">
                <p className="md:col-span-2 text-sm opacity-70">The shop name, phone and address are under <b>General</b>. Here you change the sentences visitors read.</p>
                <Field label="Tagline (shown in the top bar and footer)"><input className="input input-bordered w-full" {...register("tagline", { maxLength: 160 })} /></Field>
                <Field label="Footer “about” text (optional)"><input className="input input-bordered w-full" {...register("footerAbout", { maxLength: 400 })} /></Field>
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <div className="flex items-center justify-between"><h2 className="font-bold text-primary">Home page banners (up to 5)</h2>
                    <button type="button" className="btn btn-sm" disabled={slides.fields.length >= 5} onClick={() => slides.append({ title: "", text: "", cta: "", to: "/books" })}>+ Add banner</button></div>
                {slides.fields.map((f, i) => (
                    <div key={f.id} className="grid md:grid-cols-4 gap-2 border border-base-300 rounded-box p-3">
                        <Field label="Headline" error={errors.slides?.[i]?.title && "Required"}><input className="input input-bordered input-sm w-full" {...register(`slides.${i}.title`, { required: true, maxLength: 80 })} /></Field>
                        <div className="md:col-span-2"><Field label="Text"><input className="input input-bordered input-sm w-full" {...register(`slides.${i}.text`, { maxLength: 200 })} /></Field></div>
                        <div className="flex gap-2 items-end">
                            <Field label="Button text"><input className="input input-bordered input-sm w-full" {...register(`slides.${i}.cta`, { maxLength: 30 })} /></Field>
                            <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove banner" onClick={() => slides.remove(i)}>✕</button>
                        </div>
                        <div className="md:col-span-4"><Field label="Button link (e.g. /books?offers=true)" error={errors.slides?.[i]?.to && "Must start with /"}><input className="input input-bordered input-sm w-full" {...register(`slides.${i}.to`, { validate: (v) => v === "" || v.startsWith("/") })} /></Field></div>
                    </div>
                ))}
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <div className="flex items-center justify-between"><h2 className="font-bold text-primary">Highlights under the banner (up to 4)</h2>
                    <button type="button" className="btn btn-sm" disabled={features.fields.length >= 4} onClick={() => features.append({ icon: "star", title: "", text: "" })}>+ Add</button></div>
                {features.fields.map((f, i) => (
                    <div key={f.id} className="grid md:grid-cols-[160px_1fr_1fr_auto] gap-2 items-end">
                        <select className="select select-bordered select-sm" aria-label="Icon" {...register(`features.${i}.icon`)}>{ICONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                        <input className="input input-bordered input-sm" placeholder="Title" aria-label="Title" {...register(`features.${i}.title`, { required: true, maxLength: 40 })} />
                        <input className="input input-bordered input-sm" placeholder="Short text" aria-label="Short text" {...register(`features.${i}.text`, { maxLength: 80 })} />
                        <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove highlight" onClick={() => features.remove(i)}>✕</button>
                    </div>
                ))}
            </div>

            <LoadingButton loading={isSubmitting} loadingText="Saving…">Save site content</LoadingButton>
        </form>
    );
};

export default SiteSettings;
