import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useSite from "../../Hooks/useSite";
import { Badge, ErrorBox, Page, Spinner, act, useDocTitle } from "../../Components/Ui";

// Rename or hide authors, translators, editors, publishers and categories.
// Every item points at the entry itself, so a new name shows on all items at once; old invoices keep the name they were printed with.
const Catalog = () => {
    useDocTitle("Names");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { L, catalog } = useSite();
    const tabs = useMemo(() => [
        ["authors", L.creators, catalog.showCreator],
        ["translators", L.translators, catalog.showTranslator],
        ["editors", L.editors, catalog.showEditor],
        ["publishers", L.publishers, catalog.showPublisher],
        ["categories", L.categories, true],
    ].filter((t) => t[2]), [L, catalog]);
    const [type, setType] = useState(tabs[0]?.[0] || "categories");
    const [q, setQ] = useState("");
    const [editing, setEditing] = useState(null); // { id, name, nameAlt }
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["catalog-all", type], queryFn: () => api.get(`/catalog/${type}/all`).then((r) => r.data) });

    const shown = (data || []).filter((e) => !q.trim() || `${e.name} ${e.nameAlt || ""}`.toLowerCase().includes(q.trim().toLowerCase()));
    const reload = () => { qc.invalidateQueries({ queryKey: ["catalog-all", type] }); qc.invalidateQueries({ queryKey: ["catalog", type] }); qc.invalidateQueries({ queryKey: ["admin-books"] }); };

    const save = async () => {
        const name = editing.name.trim();
        if (!name) return;
        if (await act(() => api.patch(`/catalog/${type}/${editing.id}`, { name, nameAlt: editing.nameAlt.trim() }).then((r) => r.data), "Name updated")) { setEditing(null); reload(); }
    };
    const toggle = async (e) => {
        if (await act(() => api.patch(`/catalog/${type}/${e._id}`, { status: e.status === "hidden" ? "active" : "hidden" }).then((r) => r.data), "Updated")) reload();
    };

    return (
        <Page title="Names & categories">
            <div role="tablist" className="tabs tabs-box w-fit max-w-full overflow-x-auto">
                {tabs.map(([k, label]) => (
                    <button key={k} role="tab" type="button" className={`tab ${type === k ? "tab-active" : ""}`} onClick={() => { setType(k); setEditing(null); setQ(""); }}>{label}</button>
                ))}
            </div>
            <input className="input input-bordered w-full max-w-sm" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <ul className="bg-base-100 rounded-box shadow divide-y divide-base-300">
                    {shown.map((e) => (
                        <li key={e._id} className="p-3 flex flex-wrap items-center gap-2">
                            {editing?.id === e._id ? (
                                <>
                                    <input className="input input-bordered input-sm flex-1 min-w-40" aria-label="Name" autoFocus value={editing.name} onChange={(ev) => setEditing({ ...editing, name: ev.target.value })} onKeyDown={(ev) => { if (ev.key === "Enter") save(); if (ev.key === "Escape") setEditing(null); }} />
                                    <input className="input input-bordered input-sm flex-1 min-w-40" aria-label="Other-language name" placeholder="Other-language name (optional)" value={editing.nameAlt} onChange={(ev) => setEditing({ ...editing, nameAlt: ev.target.value })} />
                                    <button className="btn btn-primary btn-sm min-h-9" onClick={save}>Save</button>
                                    <button className="btn btn-sm min-h-9" onClick={() => setEditing(null)}>Cancel</button>
                                </>
                            ) : (
                                <>
                                    <div className="flex-1 min-w-40"><span className="font-medium">{e.name}</span>{e.nameAlt ? <span className="opacity-60"> · {e.nameAlt}</span> : null}</div>
                                    {e.status === "hidden" && <Badge status="inactive" />}
                                    <button className="btn btn-xs min-h-9" onClick={() => setEditing({ id: e._id, name: e.name, nameAlt: e.nameAlt || "" })}>Rename</button>
                                    <button className="btn btn-xs min-h-9 btn-ghost" onClick={() => toggle(e)}>{e.status === "hidden" ? "Show" : "Hide"}</button>
                                </>
                            )}
                        </li>
                    ))}
                    {!shown.length && <li className="p-4 text-sm opacity-60">Nothing found</li>}
                </ul>
            )}
            <p className="text-xs opacity-60">Hiding removes a name from the pick-lists, but items that already use it keep it.</p>
        </Page>
    );
};

export default Catalog;
