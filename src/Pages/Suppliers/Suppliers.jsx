import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { DataTable, ErrorBox, Page, Stat, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import SupplierModal from "./SupplierModal";
import { dateTime, money } from "../../utils/format";

// Every supplier, with what we owe. Click a name for the full history.
const Suppliers = () => {
    useDocTitle("Suppliers");
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const nav = useNavigate();
    const { can } = usePermissions();
    const [q, setQ] = useState("");
    const [modal, setModal] = useState(null); // { supplier? }
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["suppliers"], queryFn: () => api.get("/suppliers").then((r) => r.data) });
    const rows = useMemo(() => (data || []).filter((s) => !q.trim() || `${s.name} ${s.phone || ""}`.toLowerCase().includes(q.trim().toLowerCase())), [data, q]);
    const totalDue = (data || []).reduce((t, s) => t + (s.owed || 0), 0);

    return (
        <Page
            title="Suppliers"
            actions={
                <>
                    <input className="input input-bordered input-sm w-56" placeholder="Search supplier name / phone" aria-label="Search suppliers" value={q} onChange={(e) => setQ(e.target.value)} />
                    {can("suppliers.add") && <button type="button" className="btn btn-primary btn-sm" onClick={() => setModal({})}>+ New supplier</button>}
                </>
            }
        >
            {isLoading ? (
                <SkeletonTable />
            ) : error ? (
                <ErrorBox error={error} retry={refetch} />
            ) : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl">
                        <Stat label="Suppliers" value={`${data.length}`} />
                        <Stat label="Total we owe" value={money(totalDue)} />
                        <Stat label="Suppliers with due" value={`${data.filter((s) => s.owed > 0).length}`} />
                    </div>
                    <DataTable
                        rows={rows}
                        columns={[
                            { key: "name", label: "Supplier", render: (s) => <Link to={`/admin/suppliers/${s._id}`} className="link link-primary font-medium">{s.name}</Link> },
                            { key: "phone", label: "Phone" },
                            { key: "billed", label: "Total billed", render: (s) => money((s.openingBalance || 0) + s.purchased) },
                            { key: "paid", label: "Paid", render: (s) => money(s.paid) },
                            { key: "discount", label: "Discount", render: (s) => money(s.discount || 0) },
                            { key: "outstanding", label: "Due", render: (s) => <span className={s.outstanding > 0 ? "text-error font-semibold" : ""}>{s.outstanding < 0 ? `advance ${money(-s.outstanding)}` : money(s.outstanding)}</span> },
                            { key: "lastPaymentAt", label: "Last payment", render: (s) => (s.lastPaymentAt ? dateTime(s.lastPaymentAt) : "—") },
                            {
                                key: "act", label: "", render: (s) => (
                                    <div className="flex gap-1">
                                        {can("suppliers.edit") && <button type="button" className="btn btn-xs" onClick={() => setModal({ supplier: s })}>Edit</button>}
                                        {can("supplierPayments.add") && s.outstanding > 0 && <button type="button" className="btn btn-xs btn-primary" onClick={() => nav(`/admin/supplier-payments/new?supplierId=${s._id}`)}>Pay</button>}
                                    </div>
                                ),
                            },
                        ]}
                    />
                </>
            )}
            {modal && <SupplierModal supplier={modal.supplier} onClose={() => setModal(null)} onSaved={() => { setModal(null); qc.invalidateQueries({ queryKey: ["suppliers"] }); qc.invalidateQueries({ queryKey: ["supplier-detail"] }); }} />}
        </Page>
    );
};

export default Suppliers;
