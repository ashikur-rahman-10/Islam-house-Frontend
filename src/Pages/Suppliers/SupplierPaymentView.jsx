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
                <div className="grid grid-cols-2 border border-black/40 text-sm mt-3">
                    {[
                        ["Payment no.", p.paymentNumber, "", false],
                        ["Paid on", dateTime(p.paidAt), "", true],
                        ["Vendor", p.supplierName, [p.supplier?.phone, p.supplier?.address].filter(Boolean).join(" · "), false],
                        ["Vendor bill / memo no.", p.billNumber || "—", p.billDate ? `Bill date: ${date(p.billDate)}` : "", true],
                    ].map(([label, value, sub, right]) => (
                        <div key={label} className={`border border-black/40 px-3 py-2 min-w-0 ${right ? "text-right" : ""}`}>
                            <div className="text-[11px] uppercase tracking-wide text-black/60 leading-tight">{label}</div>
                            <div className="font-bold leading-snug break-words">{value}</div>
                            {sub && <div className="text-xs leading-snug break-words">{sub}</div>}
                        </div>
                    ))}
                </div>
                <table className="w-full text-sm mt-3">
                    <tbody>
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
                {p.billRecords?.length > 0 && (
                    <div className="mt-4">
                        <div className="font-bold mb-1">{p.billNumber ? `Payment records · Bill ${p.billNumber}` : "Payment records"}</div>
                        <table className="w-full text-sm border border-black/40 border-collapse">
                            <thead>
                                <tr>
                                    {["Payment no.", "Paid", "Discount", "Account", "Paid date"].map((h) => <th key={h} className="border border-black/40 px-2 py-1 text-left">{h}</th>)}
                                </tr>
                            </thead>
                            <tbody>
                                {p.billRecords.map((r) => (
                                    <tr key={r._id} className={r._id === p._id ? "font-bold" : ""}>
                                        <td className="border border-black/40 px-2 py-1">{r.paymentNumber}</td>
                                        <td className="border border-black/40 px-2 py-1">{money(r.amount)}</td>
                                        <td className="border border-black/40 px-2 py-1">{money(r.discount)}</td>
                                        <td className="border border-black/40 px-2 py-1">{r.accountName || (r.amount > 0 ? r.method : "—")}</td>
                                        <td className="border border-black/40 px-2 py-1 whitespace-nowrap">{dateTime(r.paidAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr className="font-bold">
                                    <td className="border border-black/40 px-2 py-1">Total</td>
                                    <td className="border border-black/40 px-2 py-1">{money(p.billPaid)}</td>
                                    <td className="border border-black/40 px-2 py-1">{money(p.billDiscount)}</td>
                                    <td className="border border-black/40 px-2 py-1" colSpan={2}>{p.billDueNow == null ? "" : `Still due on this bill: ${money(p.billDueNow)}`}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                )}
                <div className="text-xs mt-3">Prepared by: {p.createdByName || "—"}</div>
                <div className="text-xs mt-1">{`Printed on: ${dateTime(new Date())}`}</div>
                <div className="flex justify-between mt-10 text-xs">
                    <div className="border-t border-black/50 pt-1 w-40 text-center">Received by (vendor)</div>
                    <div className="border-t border-black/50 pt-1 w-40 text-center">Authorised by</div>
                </div>
            </div>
        </Page>
    );
};

export default SupplierPaymentView;
