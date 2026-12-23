import React, { useState } from "react";
import toast from "react-hot-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { ErrorBox, Page, Spinner, confirm, useDocTitle } from "../../Components/Ui";
import { errMsg } from "../../utils/format";

const Features = () => {
    useDocTitle("Features");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const [busy, setBusy] = useState("");
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["features"],
        queryFn: () => api.get("/features").then((r) => r.data),
    });

    const save = async (feature, value, confirmed = false) => {
        setBusy(feature.key);
        try {
            await api.patch("/features", { changes: { [feature.key]: value }, confirm: confirmed });
            toast.success(`${feature.label} turned ${value ? "on" : "off"}`);
            await Promise.all([refetch(), qc.invalidateQueries({ queryKey: ["public-settings"] })]);
        } catch (e) {
            const need = e?.response?.data?.details?.needsConfirm;
            if (need?.length) {
                setBusy("");
                const text = need.map((n) => `${n.label}: ${n.records} existing record(s) use it`).join("\n");
                if (await confirm(`Turn off ${feature.label}?`, `${text}\nExisting records are kept; only new actions are blocked.`)) {
                    return save(feature, value, true);
                }
                return null;
            }
            toast.error(errMsg(e));
        } finally {
            setBusy("");
        }
        return null;
    };

    return (
        <Page title="Features">
            <p className="text-sm opacity-70">
                Turn optional modules on or off. A disabled module disappears from the screens and is refused by the server. Records it already created are never deleted.
            </p>
            {isLoading ? (
                <Spinner />
            ) : error ? (
                <ErrorBox error={error} retry={refetch} />
            ) : (
                <>
                    <div className="grid gap-2">
                        {data.features.map((f) => (
                            <label key={f.key} className="bg-base-100 rounded-box p-3 flex items-start gap-3 cursor-pointer min-h-14 min-w-0">
                                <input
                                    type="checkbox"
                                    className="toggle toggle-primary mt-1"
                                    checked={f.enabled}
                                    disabled={busy === f.key}
                                    onChange={(e) => save(f, e.target.checked)}
                                />
                                <span className="flex-1 min-w-0">
                                    <span className="font-medium block">{f.label}</span>
                                    <span className="text-sm opacity-70 block">{f.description}</span>
                                    {f.requires.length > 0 && <span className="text-xs opacity-60">Needs: {f.requires.join(", ")}</span>}
                                </span>
                                {busy === f.key && <span className="loading loading-spinner loading-sm" />}
                            </label>
                        ))}
                    </div>
                    <div className="bg-base-100 rounded-box p-3">
                        <div className="font-medium mb-1">Always on (cannot be switched off)</div>
                        <ul className="list-disc ml-5 text-sm opacity-80">
                            {data.alwaysOn.map((t) => (
                                <li key={t}>{t}</li>
                            ))}
                        </ul>
                    </div>
                </>
            )}
        </Page>
    );
};

export default Features;
