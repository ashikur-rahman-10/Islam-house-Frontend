import React, { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { ErrorBox, Page, Spinner, useDocTitle } from "../../Components/Ui";
import { fetchPublicSettings } from "../../api/booksApi";
import { date, dateTime, money } from "../../utils/format";
import defaultLogo from "../../assets/Images/logo.png";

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
    // the header, tables and footer use the SAME classes as the selling invoice, on an A5 sheet, so both look alike on paper
    const nameMode = pub.data?.invoice?.shopNameLanguage || "en";
    const shopNames = (nameMode === "bn" ? [co.nameBn || co.name] : nameMode === "both" ? [co.nameBn, co.name] : [co.name]).filter(Boolean);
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
            <style>{"@page { size: A5; margin: 0 }"}</style>
            <div className="invoice-sheet inv-paper A5 shadow">
                <div className="inv-head">
                    <img className="inv-logo" src={co.logoUrl || defaultLogo} alt={co.name || "Logo"} />
                    <div className="inv-shop">
                        {shopNames.map((n) => <div key={n} className="inv-shop-name">{n}</div>)}
                        <div>{co.address}</div>
                        {co.phone && <div>{co.phone}</div>}
                    </div>
                    <div />
                </div>
                <div className="inv-sub" style={{ textAlign: "center", margin: "0 0 8px", letterSpacing: "0.12em" }}>VENDOR PAYMENT VOUCHER</div>

                <table className="inv-box">
                    <tbody>
                        <tr><td className="inv-key">Vendor</td><td className="inv-l"><b>{p.supplierName}</b></td><td className="inv-key">Payment no.</td><td className="inv-l"><b>{p.paymentNumber}</b></td></tr>
                        <tr><td className="inv-key">Address</td><td className="inv-l">{p.supplier?.address || "—"}</td><td className="inv-key">Paid on</td><td className="inv-l">{dateTime(p.paidAt)}</td></tr>
                        <tr><td className="inv-key">Contact no.</td><td className="inv-l">{p.supplier?.phone || "—"}</td><td className="inv-key">Bill no.</td><td className="inv-l">{p.billNumber || "—"}{p.billDate ? ` · ${date(p.billDate)}` : ""}</td></tr>
                    </tbody>
                </table>

                <table className="inv-box">
                    <thead>
                        <tr>{p.billAmount != null && <th>Bill total</th>}<th>Discount</th><th>Amount paid</th>{p.billDueAfter != null && <th>Still due on this bill</th>}</tr>
                    </thead>
                    <tbody>
                        <tr className="inv-total">
                            {p.billAmount != null && <td className="inv-c">{money(p.billAmount)}</td>}
                            <td className="inv-c">{money(p.discount || 0)}</td>
                            <td className="inv-c">{money(p.amount)}</td>
                            {p.billDueAfter != null && <td className="inv-c">{money(p.billDueAfter)}</td>}
                        </tr>
                    </tbody>
                </table>

                <div className="inv-line">
                    <div>
                        <div>Paid by: <b>{p.amount > 0 ? `${p.method}${p.accountName ? ` · ${p.accountName}` : ""}` : "no money paid"}</b>{p.reference ? ` · Ref: ${p.reference}` : ""}</div>
                        <div>Prepared by: {p.createdByName || "—"}</div>
                        {p.note && <div>Note: {p.note}</div>}
                    </div>
                    <div style={{ textAlign: "right" }}>
                        <div>Vendor due before: {money(p.dueBefore ?? 0)}</div>
                        <div>Vendor due after: <b>{money(p.dueAfter ?? 0)}</b></div>
                    </div>
                </div>

                {p.billRecords?.length > 0 && (
                    <>
                        <div className="inv-sub">{p.billNumber ? `Payment records · Bill ${p.billNumber}` : "Payment records"}</div>
                        <table className="inv-box">
                            <thead><tr><th>Payment no.</th><th>Paid</th><th>Discount</th><th>Account</th><th>Paid date</th></tr></thead>
                            <tbody>
                                {p.billRecords.map((r) => (
                                    <tr key={r._id} style={r._id === p._id ? { fontWeight: 700 } : undefined}>
                                        <td className="inv-c">{r.paymentNumber}</td>
                                        <td className="inv-c">{money(r.amount)}</td>
                                        <td className="inv-c">{money(r.discount)}</td>
                                        <td className="inv-c">{r.accountName || (r.amount > 0 ? r.method : "—")}</td>
                                        <td className="inv-c">{dateTime(r.paidAt)}</td>
                                    </tr>
                                ))}
                                <tr className="inv-total">
                                    <td className="inv-c">Total</td>
                                    <td className="inv-c">{money(p.billPaid)}</td>
                                    <td className="inv-c">{money(p.billDiscount)}</td>
                                    <td className="inv-c" colSpan={2}>{p.billDueNow == null ? "" : `Still due: ${money(p.billDueNow)}`}</td>
                                </tr>
                            </tbody>
                        </table>
                    </>
                )}
                <div className="inv-foot">
                    <div>
                        <div style={{ borderTop: "1px solid #555", paddingTop: 2, width: 120, textAlign: "center" }}>Received by (vendor)</div>
                    </div>
                    <div>
                        <div style={{ borderTop: "1px solid #555", paddingTop: 2, width: 120, textAlign: "center" }}>Authorised by</div>
                    </div>
                </div>
                <div className="inv-thanks">{`Printed on: ${dateTime(new Date())}`}</div>
            </div>
        </Page>
    );
};

export default SupplierPaymentView;
