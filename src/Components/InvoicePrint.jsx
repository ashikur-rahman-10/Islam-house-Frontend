import React, { useEffect, useRef, useState } from "react";
import JsBarcode from "jsbarcode";
import QRCode from "qrcode";
import { qrToken } from "../api/posApi";
import { date, dateTime } from "../utils/format";
import { takaInWords } from "../utils/numberToWords";
import defaultLogo from "../assets/Images/logo.png";

// plain numbers like the paper invoice: 4,800 / 120.25
const SIZE_KEY = "ihp_invoice_size";
const num = (n) => (Number(n) || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });

// Printable invoice. Barcode = invoice number; QR = public verification link (the token is fetched fresh, never stored raw).
export const InvoicePrint = ({ data, token: initialToken, api, autoPrint = false }) => {
    const { invoice: inv, company, invoiceSettings, customerCode, soldBy } = data;
    const payments = (data.payments || []).filter((p) => p.verificationStatus !== "rejected");
    // the paper size last used on this computer is remembered; first time it follows the Settings default
    const [size, setSize] = useState(() => {
        const last = localStorage.getItem(SIZE_KEY);
        return last === "A4" || last === "A5" ? last : invoiceSettings?.defaultSize || "A4";
    });
    const [qr, setQr] = useState("");
    const [qrReady, setQrReady] = useState(invoiceSettings?.enableQr === false);
    const [logoReady, setLogoReady] = useState(false);
    const [logoFailed, setLogoFailed] = useState(false);
    const bar = useRef(null);
    const printed = useRef(false);

    const changeSize = (v) => {
        setSize(v);
        try {
            localStorage.setItem(SIZE_KEY, v);
        } catch {
            /* storage unavailable */
        }
    };

    useEffect(() => {
        let live = true;
        (async () => {
            if (invoiceSettings?.enableQr === false) return;
            try {
                const token = initialToken || (await qrToken(api, inv._id).catch(() => null));
                if (token && live) setQr(await QRCode.toDataURL(`${window.location.origin}/verify/${token}`, { margin: 1, width: 160 }));
            } finally {
                if (live) setQrReady(true);
            }
        })();
        return () => { live = false; };
    }, [inv._id, initialToken, api, invoiceSettings?.enableQr]);

    useEffect(() => {
        if (bar.current && invoiceSettings?.enableBarcode !== false) {
            try { JsBarcode(bar.current, inv.invoiceNumber, { height: 30, displayValue: false, margin: 0 }); } catch { /* the barcode is optional */ }
        }
    }, [inv.invoiceNumber, invoiceSettings?.enableBarcode]);

    // logo is never allowed to block printing for more than 2 seconds
    useEffect(() => {
        const t = setTimeout(() => setLogoReady(true), 2000);
        return () => clearTimeout(t);
    }, []);

    // auto print: once the logo, barcode and QR are drawn, open the browser print window once
    useEffect(() => {
        if (!autoPrint || printed.current || !logoReady || !qrReady) return undefined;
        const t = setTimeout(() => {
            printed.current = true;
            window.print();
        }, 300);
        return () => clearTimeout(t);
    }, [autoPrint, logoReady, qrReady]);

    // MRP = the normal selling price; older invoices did not store it, so their list price is used
    const rows = inv.items.map((i) => {
        const mrp = Number(i.mrpSnapshot ?? i.unitPrice) || 0;
        const unit = i.quantity ? Number(i.lineTotal) / i.quantity : 0;
        const pct = mrp > 0 && unit < mrp ? Math.round((1 - unit / mrp) * 10000) / 100 : 0;
        const disc = Math.max(0, mrp * i.quantity - Number(i.lineTotal)); // how much below the MRP this line was sold
        return { ...i, mrp, unit, pct, disc };
    });
    const totalQty = rows.reduce((s, r) => s + r.quantity, 0);
    const totalMrp = rows.reduce((s, r) => s + r.mrp * r.quantity, 0);
    const totalDisc = rows.reduce((s, r) => s + r.disc, 0);
    const sellingTotal = rows.reduce((s, r) => s + Number(r.lineTotal), 0);
    // the shop name printed on the invoice: English, Bangla or both (chosen in Settings)
    const nameMode = invoiceSettings?.shopNameLanguage || "en";
    const shopNames = (nameMode === "bn" ? [company?.nameBn || company?.name] : nameMode === "both" ? [company?.nameBn, company?.name] : [company?.name]).filter(Boolean);
    const received = (Number(inv.paidAmount) || 0) - (Number(inv.refundedAmount) || 0);
    const customer = inv.customerSnapshot;

    return (
        <div>
            <style>{`@page { size: ${size}; margin: 0 }`}</style>
            <div className="no-print flex gap-2 mb-3 items-center">
                <label className="flex items-center gap-2"><span className="pos-label">Paper size</span><select className="select select-bordered select-sm" value={size} onChange={(e) => changeSize(e.target.value)}><option>A4</option><option>A5</option></select></label>
                <button className="btn btn-primary btn-sm" onClick={() => window.print()}>Print (P)</button>
            </div>

            <div className={`invoice-sheet inv-paper ${size} shadow`}>
                <div className="inv-head">
                    <img className="inv-logo" src={logoFailed || !company?.logoUrl ? defaultLogo : company.logoUrl} onLoad={() => setLogoReady(true)} onError={() => setLogoFailed(true)} alt={company?.name || "Logo"} />
                    <div className="inv-shop">
                        {shopNames.map((n) => <div key={n} className="inv-shop-name">{n}</div>)}
                        <div>{company?.address}</div>
                        {company?.phone && <div>{company.phone}</div>}
                    </div>
                    <div />
                </div>

                <div className="inv-line">
                    <div>{customerCode ? <>Customer code: <b>{customerCode}</b></> : null}</div>
                    <div>{soldBy ? `Sold by: ${soldBy}, ` : ""}{dateTime(inv.finalizedAt)}</div>
                </div>

                <table className="inv-box">
                    <tbody>
                        <tr><th className="inv-key">Name</th><td>{customer?.name || "Walk-in customer"}</td><th className="inv-key">Invoice no.</th><td className="inv-c">{inv.invoiceNumber}</td></tr>
                        <tr><th className="inv-key">Address</th><td colSpan={3}>{customer?.address || ""}</td></tr>
                        <tr><th className="inv-key">Contact no.</th><td>{customer?.phone || ""}</td><th className="inv-key">Date</th><td className="inv-c">{date(inv.finalizedAt)}</td></tr>
                    </tbody>
                </table>

                <table className="inv-box inv-items">
                    <thead>
                        <tr><th>SN</th><th className="inv-l">Book</th><th>Quantity</th><th>MRP</th><th>Unit price</th><th>Discount</th><th>Line total</th></tr>
                    </thead>
                    <tbody>
                        {rows.map((r, n) => (
                            <tr key={n}>
                                <td className="inv-c">{n + 1}</td>
                                <td>{r.titleSnapshot}</td>
                                <td className="inv-c">{r.quantity}</td>
                                <td className="inv-c">{num(r.mrp)}</td>
                                <td className="inv-c">{num(r.unit)}{r.pct > 0 && <span className="inv-pct"> {r.pct}%</span>}</td>
                                <td className="inv-c">{num(r.disc)}</td>
                                <td className="inv-r">{num(r.lineTotal)}</td>
                            </tr>
                        ))}
                        <tr className="inv-total">
                            <td colSpan={2} className="inv-r">Total:</td>
                            <td className="inv-c">{totalQty}</td>
                            <td className="inv-c">{num(totalMrp)}</td>
                            <td />
                            <td className="inv-c">{num(totalDisc)}</td>
                            <td className="inv-r">{num(sellingTotal)}</td>
                        </tr>
                    </tbody>
                </table>

                <div className="inv-sum">
                    <div>MRP total: <b>{num(totalMrp)}</b></div>
                    <div>Discount amount: <b>{num(totalDisc)}</b></div>
                    <div>Price after discount: <b>{num(sellingTotal)}</b></div>
                    {inv.shippingFee > 0 && <div>Shipping: <b>{num(inv.shippingFee)}</b></div>}
                    <div>Total amount: <b>{num(inv.grandTotal)}</b></div>
                    {inv.returnedAmount > 0 && <div>Returned: <b>-{num(inv.returnedAmount)}</b></div>}
                    <div>Total received amount: <b>{num(received)}</b></div>
                    {inv.dueAmount > 0 && <div className="inv-due">Due amount: <b>{num(inv.dueAmount)}</b></div>}
                    <div className="inv-words">Amount in words: {takaInWords(inv.grandTotal)}</div>
                </div>

                {payments.length > 0 && (
                    <>
                        <div className="inv-sub">Payment records</div>
                        <table className="inv-box">
                            <thead><tr><th>Receipt no.</th><th>Received</th><th>Account</th><th>Paid date</th></tr></thead>
                            <tbody>
                                {payments.map((p) => (
                                    <tr key={String(p._id)}>
                                        <td className="inv-c">{p.paymentNumber}{p.verificationStatus === "pending" ? " (pending)" : ""}</td>
                                        <td className="inv-c">{p.paymentType === "collection" ? num(p.amount) : `-${num(p.amount)}`}</td>
                                        <td className="inv-c">{p.accountName || p.method}</td>
                                        <td className="inv-c">{dateTime(p.receivedAt)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </>
                )}

                <div className="inv-foot">
                    <div>
                        <div>Printed on: {dateTime(new Date())}</div>
                        <div className="inv-thanks">Thank you for your purchase.</div>
                    </div>
                    {invoiceSettings?.enableBarcode !== false && <svg ref={bar} className="inv-barcode" />}
                    {qr && <div className="inv-qr"><img src={qr} alt="Scan to verify this invoice" width="92" height="92" /><div>Scan to verify</div></div>}
                </div>
            </div>
        </div>
    );
};

export default InvoicePrint;
