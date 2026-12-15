import React, { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { FaUpload, FaUndo } from "react-icons/fa";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import usePermissions from "../Hooks/usePermissions";
import BrandLogo, { useLogo } from "./BrandLogo";
import LoadingButton from "./LoadingButton";
import { act, confirm } from "./Ui";
import { fileToUploadBase64 } from "../utils/image";

// Settings -> Logo: upload a new logo (PNG with a transparent background looks best) or go back to the default.
const LogoSettings = () => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const { custom } = useLogo();
    const [busy, setBusy] = useState(false);
    const editable = can("settings.manage");

    const refresh = () => {
        qc.invalidateQueries({ queryKey: ["public-settings"] });
        qc.invalidateQueries({ queryKey: ["settings"] });
    };
    const saveUrl = (url) => api.patch("/settings", { company: { logoUrl: url } }).then((r) => r.data);

    const onFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file) return;
        setBusy(true);
        const ok = await act(async () => {
            const image = await fileToUploadBase64(file, 1000, 0.92, true); // keeps transparency
            const up = await api.post("/uploads/logo", { image, name: "logo" }).then((r) => r.data);
            await saveUrl(up.url);
            return up;
        }, "Logo updated");
        setBusy(false);
        if (ok) refresh();
    };

    const useDefault = async () => {
        if (!(await confirm("Use the default logo?", "The uploaded logo will no longer be shown (it is not deleted from ImgBB).", "Yes, use default"))) return;
        setBusy(true);
        const ok = await act(() => saveUrl(""), "Default logo restored");
        setBusy(false);
        if (ok) refresh();
    };

    return (
        <div className="bg-base-100 border border-base-300 rounded-box p-4 grid sm:grid-cols-[260px_1fr] gap-4 items-center">
            <div className="bg-base-200 rounded-box p-4 grid place-items-center min-h-32">
                <BrandLogo className="max-h-28 w-auto" />
            </div>
            <div className="space-y-2">
                <h2 className="font-bold text-primary">Logo</h2>
                <p className="text-sm opacity-70">
                    Shown in the website header, loading screen, footer and on every invoice. Use a PNG with a transparent background, at least 600 px wide. {custom ? "A custom logo is in use." : "The default logo is in use."}
                </p>
                {editable ? (
                    <div className="flex flex-wrap gap-2 items-center">
                        <label className={`btn btn-primary btn-sm ${busy ? "btn-disabled" : ""}`}>
                            <FaUpload /> {busy ? "Uploading…" : "Upload new logo"}
                            <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={onFile} disabled={busy} />
                        </label>
                        {custom && (
                            <LoadingButton className="btn btn-sm btn-outline" loading={busy} onClick={useDefault}>
                                <FaUndo /> Use default logo
                            </LoadingButton>
                        )}
                    </div>
                ) : (
                    <p className="text-xs opacity-60">Only an Admin or Super Admin can change the logo.</p>
                )}
            </div>
        </div>
    );
};

export default LogoSettings;
