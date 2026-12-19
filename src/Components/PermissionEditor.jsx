import React, { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import usePermissions from "../Hooks/usePermissions";
import useAuth from "../Hooks/useAuth";
import { ErrorBox, Spinner, act, confirm } from "./Ui";

// Checkbox editor for one employee's permissions. The server re-checks every change
// (cannot grant what you do not hold, super-only permissions, self-edit, audit log).
const PermissionEditor = ({ employee, onClose, onSaved }) => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const { user } = useAuth();
    const isSuper = user?.role === "super_admin";
    const initial = useMemo(() => new Set(employee.effectivePermissions || []), [employee]);
    const [selected, setSelected] = useState(() => new Set(initial));
    const [templateId, setTemplateId] = useState(employee.templateId || "");
    const [teamId, setTeamId] = useState(employee.teamId || "");
    const [editWindow, setEditWindow] = useState(employee.invoiceEditWindow || "30m");
    const [saving, setSaving] = useState(false);
    const [newName, setNewName] = useState("");

    const catalog = useQuery({ queryKey: ["perm-catalog"], queryFn: () => api.get("/role-templates/catalog").then((r) => r.data) });
    const templates = useQuery({ queryKey: ["role-templates"], queryFn: () => api.get("/role-templates").then((r) => r.data) });

    const lockedForMe = (key) => !initial.has(key) && (!can(key) || (catalog.data?.superOnly.includes(key) && !isSuper));

    const toggle = (key) => {
        if (lockedForMe(key)) return;
        setSelected((prev) => {
            const next = new Set(prev);
            if (next.has(key)) next.delete(key);
            else next.add(key);
            return next;
        });
    };

    const toggleGroup = (group, on) => {
        setSelected((prev) => {
            const next = new Set(prev);
            group.permissions.forEach((p) => {
                if (lockedForMe(p.key)) return;
                if (on) next.add(p.key);
                else next.delete(p.key);
            });
            return next;
        });
    };

    const applyTemplate = (id) => {
        setTemplateId(id);
        const t = templates.data?.find((x) => x.id === id);
        if (!t) return;
        // a template can only add what this admin is allowed to grant
        const next = new Set([...t.permissions].filter((p) => initial.has(p) || !lockedForMe(p)));
        setSelected(next);
    };

    const save = async () => {
        setSaving(true);
        const ok = await act(
            () => api.patch(`/employees/${employee._id}`, { permissions: [...selected], templateId: templateId || null, ...((employee.teamId || "") !== teamId.trim() && { teamId: teamId.trim() || null }), ...(selected.has("invoices.edit") && windowChanged && { invoiceEditWindow: editWindow }) }).then((r) => r.data),
            "Permissions saved",
        );
        setSaving(false);
        if (ok) {
            onSaved();
            onClose();
        }
    };

    const saveAsTemplate = async () => {
        if (!(await confirm(`Save these ${selected.size} permissions as template "${newName.trim()}"?`, ""))) return;
        const t = await act(() => api.post("/role-templates", { name: newName.trim(), permissions: [...selected] }).then((r) => r.data), "Template saved");
        if (t) {
            setNewName("");
            qc.invalidateQueries({ queryKey: ["role-templates"] });
        }
    };

    // how long after an invoice is made this person may still edit it (only matters while "Edit invoices" is ticked)
    const windowChanged = editWindow !== (employee.invoiceEditWindow || "30m") || !initial.has("invoices.edit");
    const changed = (selected.has("invoices.edit") && windowChanged) || selected.size !== initial.size || [...selected].some((p) => !initial.has(p)) || (employee.teamId || "") !== teamId.trim();

    return (
        <dialog open className="modal modal-open">
            <div className="modal-box w-full max-w-3xl max-h-[90vh] overflow-y-auto">
                <h3 className="font-bold text-lg">Permissions for {employee.name}</h3>
                <p className="text-sm opacity-70">Role: {employee.role.replace(/_/g, " ")}. Greyed boxes are permissions you are not allowed to grant.</p>
                {catalog.isLoading || templates.isLoading ? (
                    <Spinner />
                ) : catalog.error ? (
                    <ErrorBox error={catalog.error} retry={catalog.refetch} />
                ) : (
                    <>
                        <label className="form-control mt-3">
                            <span className="label-text mb-1">Team (for team sales reports)</span>
                            <input className="input input-bordered w-full" maxLength={40} value={teamId} onChange={(e) => setTeamId(e.target.value)} placeholder="e.g. dhaka-showroom" />
                        </label>
                        <label className="form-control my-3">
                            <span className="label-text mb-1">Start from a template</span>
                            <select className="select select-bordered w-full" value={templateId} onChange={(e) => applyTemplate(e.target.value)}>
                                <option value="">Custom</option>
                                {templates.data?.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                        {t.builtIn ? " (built in)" : ""}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <div className="grid gap-3">
                            {catalog.data.groups.map((g) => (
                                <fieldset key={g.id} className="border border-base-300 rounded-box p-3">
                                    <legend className="px-1 font-medium flex items-center gap-3">
                                        {g.label}
                                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleGroup(g, true)}>
                                            All
                                        </button>
                                        <button type="button" className="btn btn-ghost btn-xs" onClick={() => toggleGroup(g, false)}>
                                            None
                                        </button>
                                    </legend>
                                    <div className="grid sm:grid-cols-2 gap-1">
                                        {g.permissions.map((p) => (
                                            <label key={p.key} className={`flex items-center gap-3 min-h-11 px-2 rounded ${lockedForMe(p.key) ? "opacity-40" : "cursor-pointer hover:bg-base-200"}`}>
                                                <input
                                                    type="checkbox"
                                                    className="checkbox checkbox-sm"
                                                    checked={selected.has(p.key)}
                                                    disabled={lockedForMe(p.key)}
                                                    onChange={() => toggle(p.key)}
                                                />
                                                <span className="text-sm">{p.label}</span>
                                            </label>
                                        ))}
                                    </div>
                                </fieldset>
                            ))}
                        </div>
                        {selected.has("invoices.edit") && (
                            <label className="form-control mt-3 border border-warning rounded-box p-3">
                                <span className="label-text mb-1 font-medium">Invoice editing: when can {employee.name} edit an invoice?</span>
                                <select className="select select-bordered w-full" value={editWindow} onChange={(e) => setEditWindow(e.target.value)}>
                                    <option value="always">All the time</option>
                                    <option value="30m">Only within 30 minutes after the invoice is made</option>
                                    <option value="6h">Only within 6 hours after the invoice is made</option>
                                    <option value="1d">Only within 1 day (24 hours) after the invoice is made</option>
                                    <option value="same_day">Only on the day the invoice was made</option>
                                </select>
                            </label>
                        )}
                        {isSuper && (
                            <div className="flex gap-2 mt-3 items-end flex-wrap">
                                <input className="input input-bordered input-sm flex-1 min-w-40" placeholder="New template name" value={newName} onChange={(e) => setNewName(e.target.value)} />
                                <button type="button" className="btn btn-sm" disabled={newName.trim().length < 2} onClick={saveAsTemplate}>
                                    Save as template
                                </button>
                            </div>
                        )}
                    </>
                )}
                <div className="modal-action">
                    <button type="button" className="btn" onClick={onClose} disabled={saving}>
                        Cancel
                    </button>
                    <button type="button" className="btn btn-primary" disabled={saving || !changed} onClick={save}>
                        {saving ? "Saving…" : "Save permissions"}
                    </button>
                </div>
            </div>
            <form method="dialog" className="modal-backdrop">
                <button type="button" onClick={onClose} aria-label="Close" />
            </form>
        </dialog>
    );
};

export default PermissionEditor;
