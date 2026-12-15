import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, useDocTitle } from "../../Components/Ui";
import { date, money } from "../../utils/format";

const STATUSES = ["", "draft", "pending_approval", "approved", "accepted", "converted", "rejected", "expired", "cancelled"];

const Quotations = () => {
    useDocTitle("Quotations");
    const api = useAxiosSecure();
    const { can } = usePermissions();
    const [q, setQ] = useState("");
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["quotations", q, status, page],
        queryFn: () => api.get("/quotations", { params: { q, page, ...(status && { status }) } }).then((r) => r.data),
    });
    return (
        <Page
            title="Quotations"
            actions={
                <>
                    <input className="input input-bordered input-sm" placeholder="Search number / customer" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
                    <select className="select select-bordered select-sm" aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                        {STATUSES.map((s) => <option key={s} value={s}>{s ? s.replace("_", " ") : "All statuses"}</option>)}
                    </select>
                    {can("quotations.create") && <Link to="/admin/quotations/new" className="btn btn-primary btn-sm">New quotation</Link>}
                </>
            }
        >
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <DataTable
                        rows={data.items}
                        empty="No quotations yet"
                        columns={[
                            { key: "number", label: "Number", render: (r) => <Link className="link link-primary" to={`/admin/quotations/${r._id}`}>{r.number}</Link> },
                            { key: "customer", label: "Customer", render: (r) => r.customerSnapshot?.name },
                            { key: "total", label: "Total", render: (r) => money(r.totals.grandTotal) },
                            { key: "validUntil", label: "Valid until", render: (r) => date(r.validUntil) },
                            { key: "status", label: "Status", render: (r) => <Badge status={r.status} /> },
                            { key: "by", label: "By", render: (r) => r.createdByName },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Quotations;
