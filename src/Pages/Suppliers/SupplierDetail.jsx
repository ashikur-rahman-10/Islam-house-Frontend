import React, { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { Badge, DataTable, ErrorBox, Page, Spinner, Stat, useDocTitle } from "../../Components/Ui";
import SupplierModal from "./SupplierModal";
import SupplierVoucher from "../../Components/Suppliers/SupplierVoucher";
import { date, dateTime, money } from "../../utils/format";

// One supplier: totals, due, bills, and every payment (each with date and time). Due can be settled in part or in full.
const SupplierDetail = () => {
    const { id } = useParams();
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const nav = useNavigate();
    const { can } = usePermissions();
    const [editing, setEditing] = useState(false);
    const [openId, setOpenId] = useState(null);
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["supplier-detail", id], queryFn: () => api.get(`/suppliers/${id}`).then((r) => r.data) });
    useDocTitle(data?.supplier?.name || "Supplier");
    if (isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;
    const { supplier: s, bills, payments } = data;
    const canPay = can("supplierPayments.add");
    const canSeePay = can("supplierPayments.view") || canPay;
    const pay = (full) => nav(`/admin/supplier-payments/new?supplierId=${s._id}${full ? "&pay=full" : ""}`);

    return (
        <Page
            title={s.name}
            actions={
                <>
                    <Link to="/admin/suppliers" className="btn btn-sm">← All suppliers</Link>
                    {can("suppliers.edit") && <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>Edit name & details</button>}
                    {canPay && <button type="button" className="btn btn-sm btn-primary" onClick={() => pay(false)}>+ Add payment</button>}
                    {canPay && s.outstanding > 0 && <button type="button" className="btn btn-sm btn-secondary" onClick={() => pay(true)}>Settle full due ({money(s.outstanding)})</button>}
                </>
            }
        >
            <p className="text-sm opacity-70">{[s.phone, s.address].filter(Boolean).join(" · ") || "No phone or address saved"}</p>
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                <Stat label="Total billed" value={money((s.openingBalance || 0) + s.purchased)} hint={s.openingBalance ? `incl. opening ${money(s.openingBalance)}` : undefined} />
                <Stat label="Total paid" value={money(s.paid)} />
                <Stat label="Discount" value={money(s.discount || 0)} />
                <Stat label={s.outstanding < 0 ? "Advance paid" : "Due"} value={money(Math.abs(s.outstanding))} />
                <Stat label="No. of bills" value={`${s.billCount}`} />
                <Stat label="No. of payments" value={`${s.paymentCount}`} />
            </div>
            {s.productionCost > 0 && <p className="text-xs opacity-70">Total billed includes {money(s.productionCost)} of book-production work billed by this vendor.</p>}

            <h2 className="font-bold">Payment history</h2>
            {!canSeePay ? (
                <p className="text-sm opacity-70">You do not have permission to see payments.</p>
            ) : (
                <DataTable
                    rows={payments}
                    empty="No payment yet"
                    columns={[
                        { key: "paymentNumber", label: "Payment no." },
                        { key: "paidAt", label: "Date & time", render: (p) => dateTime(p.paidAt) },
                        { key: "billNumber", label: "Bill no." },
                        { key: "amount", label: "Paid", render: (p) => money(p.amount) },
                        { key: "discount", label: "Discount", render: (p) => money(p.discount || 0) },
                        { key: "method", label: "Method" },
                        { key: "dueAfter", label: "Due after", render: (p) => (p.dueAfter == null ? "—" : money(p.dueAfter)) },
                        { key: "createdByName", label: "By" },
                        { key: "act", label: "", render: (p) => <button type="button" className="btn btn-xs" onClick={() => setOpenId(p._id)}>View</button> },
                    ]}
                />
            )}

            <h2 className="font-bold">Bills (purchases)</h2>
            <DataTable
                rows={bills}
                empty="No purchase bills"
                columns={[
                    { key: "purchaseNumber", label: "Purchase no." },
                    { key: "createdAt", label: "Date", render: (b) => date(b.createdAt) },
                    { key: "totalCost", label: "Amount", render: (b) => money(b.totalCost) },
                    { key: "status", label: "Status", render: (b) => <Badge status={b.status} /> },
                ]}
            />
            {editing && <SupplierModal supplier={s} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); qc.invalidateQueries({ queryKey: ["supplier-detail", id] }); qc.invalidateQueries({ queryKey: ["suppliers"] }); }} />}
            {openId && <SupplierVoucher id={openId} onClose={() => setOpenId(null)} />}
        </Page>
    );
};

export default SupplierDetail;
