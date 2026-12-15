import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import useAuth from "../../Hooks/useAuth";
import PermissionEditor from "../../Components/PermissionEditor";
import EmployeeFormModal from "../../Components/Employees/EmployeeFormModal";
import ResetPasswordModal from "../../Components/Employees/ResetPasswordModal";
import ActivityModal from "../../Components/Employees/ActivityModal";
import { ROLE_LABELS, roleName } from "../../Components/Employees/roles";
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, act, askReason, confirm, useDocTitle } from "../../Components/Ui";
import { date, dateTime } from "../../utils/format";

const Employees = () => {
    useDocTitle("Employees");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { user } = useAuth();
    const [q, setQ] = useState("");
    const [role, setRole] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const [modal, setModal] = useState(null); // { type: form|permissions|reset|activity, employee }
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["employees", q, role, status, page],
        queryFn: () => api.get("/employees", { params: { page, limit: 20, ...(q && { q }), ...(role && { role }), ...(status && { status }) } }).then((r) => r.data),
        keepPreviousData: true,
    });
    const reload = () => qc.invalidateQueries({ queryKey: ["employees"] });
    const set = (fn) => (e) => { fn(e.target.value); setPage(1); };
    const isSuper = user.role === "super_admin";

    // nothing is ever deleted: a deactivated employee cannot sign in, and every sale / invoice / return they made stays as it was
    const toggle = async (e) => {
        if (e.isActive) {
            const reason = await askReason(`Deactivate ${e.name}? They lose access at once. Reason:`);
            if (!reason) return;
            if (await act(() => api.patch(`/employees/${e._id}/status`, { active: false, reason }).then((r) => r.data), "Employee deactivated")) reload();
        } else if (await confirm(`Reactivate ${e.name}?`, "They will be able to sign in again.")) {
            if (await act(() => api.patch(`/employees/${e._id}/status`, { active: true }).then((r) => r.data), "Employee reactivated")) reload();
        }
    };

    const canTouch = (e) => String(e._id) !== String(user._id) && (isSuper || !["super_admin", "admin"].includes(e.role));

    return (
        <Page title="Employees" actions={<button className="btn btn-primary btn-sm" onClick={() => setModal({ type: "form" })}>+ New employee</button>}>
            <div className="flex flex-wrap gap-2">
                <input className="input input-bordered input-sm w-full sm:w-64" placeholder="Search name or username" aria-label="Search" value={q} onChange={set(setQ)} />
                <select className="select select-bordered select-sm" aria-label="Role" value={role} onChange={set(setRole)}>
                    <option value="">All roles</option>
                    {Object.entries(ROLE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <select className="select select-bordered select-sm" aria-label="Status" value={status} onChange={set(setStatus)}>
                    <option value="">Active and inactive</option>
                    <option value="active">Active</option>
                    <option value="disabled">Inactive</option>
                </select>
            </div>
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <DataTable
                        rows={data.items}
                        empty="No employees found"
                        columns={[
                            { key: "name", label: "Name", render: (e) => (<div><div className="font-medium">{e.name}</div>{e.loginMethod === "firebase" && <div className="text-xs opacity-60">signs in with Google</div>}</div>) },
                            { key: "username", label: "Username", render: (e) => e.username || <span className="opacity-50">not set</span> },
                            { key: "role", label: "Role", render: (e) => roleName(e.role) },
                            { key: "status", label: "Status", render: (e) => <Badge status={e.isActive ? "active" : "inactive"} /> },
                            { key: "createdAt", label: "Created", render: (e) => date(e.createdAt) },
                            { key: "lastLoginAt", label: "Last login", render: (e) => (e.lastLoginAt ? dateTime(e.lastLoginAt) : "never") },
                            { key: "lastActivityAt", label: "Last activity", render: (e) => (e.lastActivityAt ? dateTime(e.lastActivityAt) : "—") },
                            { key: "act", label: "", render: (e) => (
                                <div className="flex gap-1 flex-wrap">
                                    <button className="btn btn-xs min-h-9" onClick={() => setModal({ type: "activity", employee: e })}>Activity</button>
                                    {canTouch(e) && <button className="btn btn-xs min-h-9" onClick={() => setModal({ type: "form", employee: e })}>Edit</button>}
                                    {canTouch(e) && e.role !== "super_admin" && <button className="btn btn-xs min-h-9" onClick={() => setModal({ type: "permissions", employee: e })}>Permissions</button>}
                                    {canTouch(e) && <button className="btn btn-xs min-h-9" onClick={() => setModal({ type: "reset", employee: e })}>Reset password</button>}
                                    {canTouch(e) && <button className={`btn btn-xs min-h-9 ${e.isActive ? "btn-error btn-outline" : "btn-success"}`} onClick={() => toggle(e)}>{e.isActive ? "Deactivate" : "Reactivate"}</button>}
                                </div>) },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}

            {modal?.type === "form" && <EmployeeFormModal api={api} employee={modal.employee} actorRole={user.role} selfId={user._id} onClose={() => setModal(null)} onSaved={() => { setModal(null); reload(); }} />}
            {modal?.type === "permissions" && <PermissionEditor employee={modal.employee} onClose={() => setModal(null)} onSaved={reload} />}
            {modal?.type === "reset" && <ResetPasswordModal api={api} employee={modal.employee} onClose={() => { setModal(null); reload(); }} />}
            {modal?.type === "activity" && <ActivityModal api={api} employee={modal.employee} onClose={() => setModal(null)} />}
        </Page>
    );
};

export default Employees;
