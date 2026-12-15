import React from "react";
import { date, money } from "../utils/format";

// The printable A4 quotation. Printing works because the project's print CSS shows only .invoice-sheet (styles/index.css).
const QuotationSheet = ({ q, company }) => {
    const orderDisc = Number(q.orderDiscount) || 0;
    const lineDisc = q.lines.reduce((t, l) => t + (Number(l.discountAmount) || 0), 0);
    const notFinal = ["draft", "pending_approval"].includes(q.status);
    return (
            <div className="invoice-sheet A4 shadow">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, borderBottom: "2px solid #111", paddingBottom: 8 }}>
                    <div>
                        {company?.logoUrl && <img src={company.logoUrl} alt="" style={{ height: 48, marginBottom: 4 }} />}
                        <div style={{ fontSize: 18, fontWeight: 700 }}>{company?.name}</div>
                        <div>{company?.address}</div>
                        <div>{company?.phone}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1 }}>QUOTATION</div>
                        <div>No: {q.number}</div>
                        <div>Date: {date(q.createdAt)}</div>
                        <div>Valid until: {date(q.validUntil)}</div>
                    </div>
                </div>
                {notFinal && <div style={{ margin: "8px 0", padding: 6, border: "1px dashed #999", textAlign: "center" }}>Not yet approved — for internal review only</div>}
                {q.status === "expired" && <div style={{ margin: "8px 0", padding: 6, border: "1px dashed #999", textAlign: "center" }}>This quotation has expired</div>}
                <div style={{ margin: "10px 0" }}>
                    <strong>Prepared for:</strong> {q.customerSnapshot?.name}
                    {q.customerSnapshot?.phone ? ` · ${q.customerSnapshot.phone}` : ""}
                    {q.customerSnapshot?.address ? <div>{q.customerSnapshot.address}</div> : null}
                    {q.priceList === "wholesale" && <div>Price list: Wholesale</div>}
                </div>
                <table>
                    <thead>
                        <tr><th>#</th><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Discount</th><th className="num">Amount</th></tr>
                    </thead>
                    <tbody>
                        {q.lines.map((l, n) => (
                            <tr key={String(l.bookId)}>
                                <td>{n + 1}</td>
                                <td>{l.titleSnapshot}{l.skuSnapshot ? <div style={{ fontSize: 10, color: "#555" }}>{l.skuSnapshot}</div> : null}</td>
                                <td className="num">{l.quantity}</td>
                                <td className="num">{money(l.unitPrice)}</td>
                                <td className="num">{l.discountAmount ? money(l.discountAmount) : ""}</td>
                                <td className="num">{money(l.unitPrice * l.quantity - (l.discountAmount || 0))}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                <div style={{ marginLeft: "auto", width: 260, marginTop: 10 }}>
                    <table>
                        <tbody>
                            <tr><td>Subtotal</td><td className="num">{money(q.totals.subtotal)}</td></tr>
                            {lineDisc > 0 && <tr><td>Item discounts</td><td className="num">−{money(lineDisc)}</td></tr>}
                            {orderDisc > 0 && <tr><td>Extra discount</td><td className="num">−{money(orderDisc)}</td></tr>}
                            <tr><td><strong>Total</strong></td><td className="num"><strong>{money(q.totals.grandTotal)}</strong></td></tr>
                        </tbody>
                    </table>
                </div>
                {q.notes && <p style={{ whiteSpace: "pre-line", marginTop: 12 }}><strong>Notes:</strong> {q.notes}</p>}
                <p style={{ marginTop: 12, fontSize: 11, color: "#444" }}>Prices are fixed until {date(q.validUntil)}. Stock is confirmed when this quotation becomes an invoice{q.reservation ? " (stock is currently held for you)" : ""}.</p>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 48 }}>
                    <div style={{ borderTop: "1px solid #111", width: 180, textAlign: "center", paddingTop: 4 }}>Customer</div>
                    <div style={{ borderTop: "1px solid #111", width: 180, textAlign: "center", paddingTop: 4 }}>Authorized signature</div>
                </div>
            </div>
    );
};

export default QuotationSheet;
