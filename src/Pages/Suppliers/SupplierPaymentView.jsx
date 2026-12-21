import React, { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { ErrorBox, Page, Spinner, useDocTitle } from "../../Components/Ui";
import { fetchPublicSettings } from "../../api/booksApi";
import { date, dateTime, money } from "../../utils/format";

// One vendor payment as its own page: the printable voucher, who made it and when.
const SupplierPaymentView = () => {
    const { id } = useParams();
    const api = useAxiosSecure();
    const nav = useNavigate();
    const { can } = usePermissions();
    const pub = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings });
    const { data: p, isLoading, error, refetch } = useQuery({ queryKey: ["supplier-payment", id], queryFn: () => api.get(`/supplier-payments/${id}`).then((r) => r.data.payment) });
    useDocTitle(p ? p.paymentNumber : "Vendor payment");
    useEffect(() => {
        const onKey = (e) => {
            if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
            if (e.key.toLowerCase() === "p") window.print();
            else if (e.key.toLowerCase() === "n" && can("supplierPayments.add")) nav("/admin/supplier-payments/new");
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [nav, can]);
    if (isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;
    const co = pub.data?.company || {};
    const Row = ({ k, v, bold }) => (
        <tr>
            <td className="py-1 pr-4 text-black/70">{k}</td>
            <td className={`py-1 text-right ${bold ? "font-bold" : ""}`}>{v || "—"}</td>
        </tr>
    );
    return (
        <Page
            title={p.paymentNumber}
            actions={
                <>
                    <Link to="/admin/supplier-payments" className="btn btn-sm">← Payment History</Link>
                    <Link to={`/admin/suppliers/${p.supplierId}`} className="btn btn-sm">Vendor page</Link>
                    {can("supplierPayments.add") && <Link to="/admin/supplier-payments/new" className="btn btn-sm btn-secondary">+ Add another payment (N)</Link>}
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()}>Print (P)</button>
                </>
            }
        >
            <div className="print-area bg-white text-black p-4 max-w-xl rounded-box shadow" data-theme="light">
                <div className="text-center border-b border-black/30 pb-2">
                    <div className="text-xl font-bold">{co.name}</div>
                    <div className="text-xs">{[co.address, co.phone].filter(Boolean).join(" · ")}</div>
                    <div className="mt-1 font-semibold tracking-wide">VENDOR PAYMENT VOUCHER</div>
                </div>
                <div className="flex justify-between text-sm mt-2">
                    <div><div className="text-black/70">Payment no.</div><div className="font-bold">{p.paymentNumber}</div></div>
                    <div className="text-right"><div className="text-black/70">Paid on</div><div className="font-bold">{dateTime(p.paidAt)}</div></div>
                </div>
                <div className="mt-2 text-sm">
                    <div className="text-black/70">Vendor</div>
                    <div className="font-bold">{p.supplierName}</div>
                    <div>{[p.supplier?.phone, p.supplier?.address].filter(Boolean).join(" · ")}</div>
                </div>
                <table className="w-full text-sm mt-3">
                    <tbody>
                        <Row k="Vendor bill / memo no." v={p.billNumber} />
                        <Row k="Bill date" v={p.billDate ? date(p.billDate) : ""} />
                        {p.billAmount != null && <Row k="Bill total" v={money(p.billAmount)} />}
                        <Row k="Bill amount settled" v={money(p.amount + (p.discount || 0))} />
                        <Row k="Discount (negotiated)" v={money(p.discount || 0)} />
                        <Row k="Amount paid" v={money(p.amount)} bold />
                        <Row k="Paid by" v={p.amount > 0 ? `${p.method}${p.accountName ? ` · ${p.accountName}` : ""}` : "no money paid"} />
                        {p.reference && <Row k="Reference" v={p.reference} />}
                        {p.billDueAfter != null && <Row k="Still due on this bill" v={money(p.billDueAfter)} bold />}
                        <Row k="Vendor due before this payment" v={money(p.dueBefore ?? 0)} />
                        <Row k="Vendor due after this payment" v={money(p.dueAfter ?? 0)} bold />
                        {p.note && <Row k="Note" v={p.note} />}
                    </tbody>
                </table>
                <div className="text-xs mt-2">Prepared by: {p.createdByName || "—"}</div>
                <div className="flex justify-between mt-10 text-xs">
                    <div className="border-t border-black/50 pt-1 w-40 text-center">Received by (vendor)</div>
                    <div className="border-t border-black/50 pt-1 w-40 text-center">Authorised by</div>
                </div>
            </div>
        </Page>
    );
};

export default SupplierPaymentView;
