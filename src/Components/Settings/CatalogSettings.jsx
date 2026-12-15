import React, { useEffect, useState } from "react";
import { useFieldArray, useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import LoadingButton from "../LoadingButton";
import { Field, act, confirm } from "../Ui";
import { DEFAULT_CATALOG } from "../../utils/siteConfig";

const LABELS = [
    ["itemName", "Item (singular)", "Book / Medicine / Product"], ["itemNamePlural", "Item (plural)", "Books / Medicines / Products"],
    ["creatorLabel", "Creator (singular)", "Author / Brand"], ["creatorLabelPlural", "Creator (plural)", "Authors / Brands"],
    ["translatorLabel", "Second creator (singular)", "Translator"], ["translatorLabelPlural", "Second creator (plural)", "Translators"],
    ["editorLabel", "Third creator (singular)", "Editor"], ["editorLabelPlural", "Third creator (plural)", "Editors"],
    ["publisherLabel", "Maker (singular)", "Publisher / Manufacturer"], ["publisherLabelPlural", "Maker (plural)", "Publishers / Manufacturers"],
    ["categoryLabel", "Category (singular)", "Category"], ["categoryLabelPlural", "Category (plural)", "Categories"],
    ["codeLabel", "Code field name", "ISBN / Barcode / Model"],
];
const FLAGS = [
    ["showCreator", "Creator (author / brand)"], ["showTranslator", "Second creator (translator)"], ["showEditor", "Third creator (editor)"], ["showPublisher", "Maker (publisher / manufacturer)"],
    ["showCode", "Code (ISBN / barcode)"], ["showPages", "Pages"], ["showBinding", "Binding"], ["showEdition", "Edition"], ["showLanguage", "Language"],
];
const TYPES = [["text", "Text"], ["number", "Number"], ["date", "Date"], ["yesno", "Yes / No"], ["select", "Choose from a list"]];

const slug = (label) => label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
const keyFor = (label, used) => {
    let base = slug(label) || "field";
    if (!/^[a-z]/.test(base)) base = `f_${base}`;
    base = base.slice(0, 26);
    let key = base;
    for (let n = 2; used.has(key); n += 1) key = `${base}_${n}`;
    used.add(key);
    return key;
};
const toForm = (c) => ({ ...DEFAULT_CATALOG, ...c, customFields: (c?.customFields || []).map((f) => ({ ...f, optionsText: (f.options || []).join(", ") })) });

// Settings -> Catalog type: what the shop sells. Changes the words on screen, the product form fields and the extra fields.
const CatalogSettings = ({ settings, onSaved }) => {
    const api = useAxiosSecure();
    const presets = useQuery({ queryKey: ["catalog-presets"], queryFn: () => api.get("/settings/presets").then((r) => r.data), staleTime: 600000 });
    const [presetKey, setPresetKey] = useState(settings.catalog?.preset || "books");
    const [alsoSite, setAlsoSite] = useState(false);
    const {
        register, control, handleSubmit, reset, watch,
        formState: { errors, isSubmitting },
    } = useForm({ defaultValues: toForm(settings.catalog) });
    const fields = useFieldArray({ control, name: "customFields" });
    useEffect(() => {
        reset(toForm(settings.catalog));
    }, [settings.catalog, reset]);
    const trackExpiry = watch("trackExpiry");

    const applyPreset = async () => {
        const p = presets.data?.[presetKey];
        if (!p) return;
        if (!(await confirm(`Use “${p.label}”?`, "This replaces the words and extra fields below. Products you already added are NOT changed or deleted.", "Yes, use it"))) return;
        reset(toForm(p.catalog));
    };

    const submit = async (v) => {
        const used = new Set(v.customFields.map((f) => f.key).filter(Boolean));
        const catalog = {
            preset: presetKey,
            ...Object.fromEntries(LABELS.map(([k]) => [k, String(v[k]).trim()])),
            ...Object.fromEntries(FLAGS.map(([k]) => [k, !!v[k]])),
            trackExpiry: !!v.trackExpiry,
            expiryWarnDays: Number(v.expiryWarnDays) || 90,
            customFields: v.customFields.map((f) => ({
                key: f.key || keyFor(f.label, used),
                label: f.label.trim(),
                type: f.type,
                options: f.type === "select" ? f.optionsText.split(",").map((s) => s.trim()).filter(Boolean) : [],
                showOnStorefront: !!f.showOnStorefront,
                required: !!f.required,
            })),
        };
        const p = presets.data?.[presetKey];
        const body = { catalog, ...(alsoSite && p?.site ? { site: { tagline: p.site.tagline, slides: p.site.slides } } : {}) };
        if (await act(() => api.patch("/settings", body).then((r) => r.data), "Catalog type saved")) onSaved();
    };

    return (
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <h2 className="font-bold text-primary">What does your shop sell?</h2>
                <div className="flex flex-wrap gap-2 items-end">
                    <label className="flex flex-col text-sm">Start from a ready-made type
                        <select className="select select-bordered select-sm" value={presetKey} onChange={(e) => setPresetKey(e.target.value)}>
                            {Object.entries(presets.data || { [presetKey]: { label: presetKey } }).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
                            <option value="custom">Custom</option>
                        </select>
                    </label>
                    <button type="button" className="btn btn-sm btn-outline btn-primary" disabled={!presets.data?.[presetKey]} onClick={applyPreset}>Use this type</button>
                    <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={alsoSite} onChange={(e) => setAlsoSite(e.target.checked)} />Also replace the home page banners and tagline</label>
                </div>
                <p className="text-xs opacity-70">Already-added products are never changed. Only the words and which fields are asked for change.</p>
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <h2 className="font-bold text-primary">Words used on the site</h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {LABELS.map(([k, label, hint]) => (
                        <Field key={k} label={label} error={errors[k] && "Required"}>
                            <input className="input input-bordered input-sm w-full" placeholder={hint} {...register(k, { required: true, maxLength: 30 })} />
                        </Field>
                    ))}
                </div>
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <h2 className="font-bold text-primary">Fields on the product form</h2>
                <div className="flex flex-wrap gap-x-6 gap-y-2">
                    {FLAGS.map(([k, label]) => (
                        <label key={k} className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" {...register(k)} />{label}</label>
                    ))}
                </div>
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-3">
                <div className="flex items-center justify-between">
                    <h2 className="font-bold text-primary">Extra fields (up to 12)</h2>
                    <button type="button" className="btn btn-sm" disabled={fields.fields.length >= 12} onClick={() => fields.append({ key: "", label: "", type: "text", optionsText: "", showOnStorefront: true, required: false })}>+ Add field</button>
                </div>
                <p className="text-xs opacity-70">Examples: Generic name, Strength, Model, Warranty (months), Size, Colour. They appear on the product form and, if ticked, on the product page.</p>
                {fields.fields.map((f, i) => (
                    <div key={f.id} className="grid md:grid-cols-[1fr_170px_1fr_auto] gap-2 items-start border border-base-300 rounded-box p-3">
                        <Field label="Field name" error={errors.customFields?.[i]?.label && "Required"}><input className="input input-bordered input-sm w-full" {...register(`customFields.${i}.label`, { required: true, maxLength: 40 })} /></Field>
                        <Field label="Type"><select className="select select-bordered select-sm w-full" {...register(`customFields.${i}.type`)}>{TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
                        {watch(`customFields.${i}.type`) === "select" ? (
                            <Field label="Choices (comma separated)" error={errors.customFields?.[i]?.optionsText && "Add at least one choice"}><input className="input input-bordered input-sm w-full" placeholder="Tablet, Capsule, Syrup" {...register(`customFields.${i}.optionsText`, { validate: (v) => v.split(",").some((s) => s.trim()) })} /></Field>
                        ) : <div />}
                        <button type="button" className="btn btn-ghost btn-sm mt-6" aria-label="Remove field" onClick={() => fields.remove(i)}>✕</button>
                        <div className="md:col-span-4 flex flex-wrap gap-6 text-sm">
                            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" {...register(`customFields.${i}.showOnStorefront`)} />Show on the product page</label>
                            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" {...register(`customFields.${i}.required`)} />Required when adding a product</label>
                        </div>
                    </div>
                ))}
            </div>

            <div className="bg-base-100 border border-base-300 rounded-box p-4 space-y-2">
                <h2 className="font-bold text-primary">Expiry dates (medicine, food, cosmetics)</h2>
                <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" {...register("trackExpiry")} />Track expiry dates</label>
                <p className="text-xs opacity-70">When on: every purchase line needs an expiry date, the batch that expires first is sold first, expired batches are never sold, and Reports → Expiry lists stock that is expired or about to expire.</p>
                {trackExpiry && <label className="flex items-center gap-2 text-sm">Warn this many days before expiry <input type="number" min="1" max="730" className="input input-bordered input-sm w-24" {...register("expiryWarnDays")} /></label>}
            </div>

            <LoadingButton loading={isSubmitting} loadingText="Saving…">Save catalog type</LoadingButton>
        </form>
    );
};

export default CatalogSettings;
