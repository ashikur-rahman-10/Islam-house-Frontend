import React from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaArrowLeft, FaFileInvoiceDollar } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Badge, ErrorBox, Page, Spinner, useDocTitle } from "../../Components/Ui";
import { dateTime, money } from "../../utils/format";

const Row = ({ label, children }) => (
    <div className="flex flex-wrap justify-between gap-2 border-b border-base-200 py-2 last:border-0">
        <span className="opacity-70">{label}</span>
        <span className="font-semibold text-right">{children || "—"}</span>
    </div>
);

const TYPE = { collection: "Payment received", refund: "Refund", reversal: "Reversal (cancels a payment)" };

// Opened from a payment number on the Payments page
const PaymentDetail = () => {
    const { number } = useParams();
    useDocTitle(`Payment ${number}`);
    const api = useAxiosSecure();
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["payment", number],
        queryFn: () => api.get(`/payments/by-number/${encodeURIComponent(number)}`).then((r) => r.data),
    });

    return (
        <Page title={`Payment ${number}`} actions={<Link to="/admin/payments" className="btn btn-sm gap-2"><FaArrowLeft />Payments</Link>}>
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (() => {
                const { payment: p, invoice, customer } = data;
                const out = p.paymentType !== "collection";
                return (
                    <div className="grid lg:grid-cols-2 gap-4">
                        <div className="bg-base-100 rounded-box shadow p-4 border-t-4 border-primary">
                            <h3 className="font-bold text-lg mb-2">Payment</h3>
                            <Row label="Payment no.">{p.paymentNumber}</Row>
                            <Row label="Type">{TYPE[p.paymentType] || p.paymentType}</Row>
                            <Row label="Amount"><span className={`text-xl ${out ? "text-error" : "text-success"}`}>{out ? "-" : ""}{money(p.amount)}</span></Row>
                            <Row label="Method">{p.method}</Row>
                            <Row label="Account">{data.accountName}</Row>
                            <Row label="Transaction ref">{p.transactionReference}</Row>
                            <Row label="Status"><Badge status={p.verificationStatus} /></Row>
                            <Row label="Received">{dateTime(p.receivedAt)}</Row>
                            <Row label="Received by">{data.collectedByName}</Row>
                            {p.verifiedAt && <Row label="Verified by">{`${data.verifiedByName || ""} · ${dateTime(p.verifiedAt)}`}</Row>}
                            {p.reason && <Row label="Reason">{p.reason}</Row>}
                            {data.reversalOfNumber && <Row label="Cancels payment"><Link className="link link-primary" to={`/admin/payments/${data.reversalOfNumber}`}>{data.reversalOfNumber}</Link></Row>}
                            {data.reversedByNumber && <Row label="Cancelled by"><Link className="link link-primary" to={`/admin/payments/${data.reversedByNumber}`}>{data.reversedByNumber}</Link></Row>}
                        </div>

                        <div className="space-y-4">
                            <div className="bg-base-100 rounded-box shadow p-4 border-t-4 border-info">
                                <h3 className="font-bold text-lg mb-2">Invoice</h3>
                                {invoice ? (
                                    <>
                                        <Row label="Invoice"><Link className="link link-primary inline-flex items-center gap-1" to={`/admin/invoices/${invoice.invoiceNumber}`}><FaFileInvoiceDollar />{invoice.invoiceNumber}</Link></Row>
                                        <Row label="Invoice date">{dateTime(invoice.finalizedAt)}</Row>
                                        <Row label="Invoice total">{money(invoice.grandTotal)}</Row>
                                        <Row label="Paid so far">{money(invoice.paidAmount)}</Row>
                                        <Row label="Due now"><span className={invoice.dueAmount > 0 ? "text-error" : ""}>{money(invoice.dueAmount)}</span></Row>
                                        <Row label="Invoice status"><Badge status={invoice.paymentStatus} /></Row>
                                    </>
                                ) : <p className="opacity-70">Not linked to an invoice (online order or advance).</p>}
                            </div>
                            <div className="bg-base-100 rounded-box shadow p-4 border-t-4 border-secondary">
                                <h3 className="font-bold text-lg mb-2">Customer</h3>
                                <Row label="Name">{customer?.name || invoice?.customerSnapshot?.name || "Walk-in"}</Row>
                                <Row label="Mobile">{customer?.phone || invoice?.customerSnapshot?.phone}</Row>
                                {customer?.code && <Row label="Customer code">{customer.code}</Row>}
                            </div>
                        </div>
                    </div>
                );
            })()}
        </Page>
    );
};

export default PaymentDetail;
