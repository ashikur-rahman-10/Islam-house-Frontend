import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ErrorBox, Pager, Spinner } from "../Ui";
import { dateTime } from "../../utils/format";

// What this employee did, newest first (sign-ins, sales, stock changes, edits...). Read-only: nobody can edit or delete it.
const ActivityModal = ({ api, employee, onClose }) => {
    const [page, setPage] = useState(1);
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["employee-activity", employee._id, page], queryFn: () => api.get(`/employees/${employee._id}/activity`, { params: { page } }).then((r) => r.data) });
    return (
        <dialog open className="modal modal-open">
            <div className="modal-box w-full max-w-2xl max-h-[92vh] overflow-y-auto grid gap-3">
                <h3 className="font-bold text-lg">Activity of {employee.name}</h3>
                {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="table table-sm">
                                <thead><tr><th>When</th><th>What</th><th>Area</th><th>From</th></tr></thead>
                                <tbody>
                                    {data.items.map((a) => (
                                        <tr key={a._id}><td className="whitespace-nowrap">{dateTime(a.createdAt)}</td><td>{String(a.action).replace(/[._]/g, " ")}{a.reason ? <div className="text-xs opacity-60">{a.reason}</div> : null}</td><td>{a.module || a.entityType}</td><td className="text-xs">{a.ip}</td></tr>
                                    ))}
                                    {!data.items.length && <tr><td colSpan={4} className="opacity-60">Nothing recorded yet</td></tr>}
                                </tbody>
                            </table>
                        </div>
                        <Pager data={data} page={page} setPage={setPage} />
                    </>
                )}
                <div className="modal-action"><button type="button" className="btn" onClick={onClose}>Close</button></div>
            </div>
        </dialog>
    );
};

export default ActivityModal;
