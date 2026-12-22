import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { ErrorBox, Page, Spinner, useDocTitle } from "../../Components/Ui";
import DateFilter, { dateLabel, dateParams } from "../../Components/DateFilter";
import { fetchPublicSettings } from "../../api/booksApi";
import { date, dateTime, money } from "../../utils/format";

// A vendor statement to print: every bill and payment in date order with a running balance (what we still owe).
const SupplierStatement = () => {
    const { id } = useParams();
    const api = useAxiosSecure();
    const [range, setRange] = useState({ from: "", to: "", quick: "" }); // all time
    const pub = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings });
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["supplier-statement", id, range.from, range.to],
        queryFn: () => api.get(`/suppliers/${id}/statement`, { params: dateParams(range) }).then((r) => r.data),
    });
    useDocTitle(data ? `Statement - ${data.supplier.name}` : "Vendor statement");
    const co = pub.data?.company || {};
    const cell = "border border-black/60 px-2 py-[3px]";
    return (
        <Page
            title="Vendor statement"
            actions={
                <>
                    <Link to={`/admin/suppliers/${id}`} className="btn btn-sm">← Vendor page</Link>
                    <button type="button" className="btn btn-sm btn-primary" onClick={() => window.print()} disabled={!data}>Print statement</button>
                </>
            }
        >
            <div className="no-print"><DateFilter value={range} onChange={setRange} /></div>
            {isLoading ? (
                <Spinner />
            ) : error ? (
                <ErrorBox error={error} retry={refetch} />
            ) : (
                <div className="print-area mx-auto bg-white text-black w-full max-w-[210mm] min-h-[270mm] print:min-h-0 p-[10mm] print:p-0 shadow print:shadow-none overflow-x-auto text-[12px] leading-snug" data-theme="light">
                    <style>{"@page { size: A4; margin: 6mm; }"}</style>
                    <div className="text-center border-b-2 border-black/70 pb-2">
                        <div className="text-xl font-bold">{co.name}</div>
                        <div className="text-xs">{[co.address, co.phone].filter(Boolean).join(" · ")}</div>
                        </div>
                    <div className="text-center font-semibold tracking-[0.25em] text-[12px] py-1 my-2 bg-black/[0.05] border-y border-black/30">VENDOR STATEMENT</div>
                    <div className="grid grid-cols-2 border border-black/40 text-sm mt-3">
                        <div className="border border-black/40 px-3 py-2 min-w-0">
                            <div className="text-[11px] uppercase tracking-wide text-black/60 leading-tight">Vendor</div>
                            <div className="font-bold leading-snug break-words">{data.supplier.name}</div>
                            <div className="text-xs leading-snug break-words">{[data.supplier.phone, data.supplier.address].filter(Boolean).join(" · ")}</div>
                        </div>
                        <div className="border border-black/40 px-3 py-2 text-right">
                            <div className="text-[11px] uppercase tracking-wide text-black/60 leading-tight">Period</div>
                            <div className="font-bold leading-snug">{dateLabel(range)}</div>
                            <div className="text-xs">{`Printed on: ${dateTime(new Date())}`}</div>
                        </div>
                    </div>
                    <table className="w-full border border-black/60 border-collapse mt-3">
                        <thead>
                            <tr>
                                <th className={`${cell} bg-black/[0.05] text-left`}>Date</th>
                                <th className={`${cell} bg-black/[0.05] text-left`}>Particulars</th>
                                <th className={`${cell} bg-black/[0.05] text-right`}>Bill</th>
                                <th className={`${cell} bg-black/[0.05] text-right`}>Paid</th>
                                <th className={`${cell} bg-black/[0.05] text-right`}>Discount</th>
                                <th className={`${cell} bg-black/[0.05] text-right`}>Balance due</th>
                            </tr>
                        </thead>
                        <tbody>
                            {range.from && (
                                <tr className="font-semibold">
                                    <td className={cell} colSpan={5}>Balance brought forward</td>
                                    <td className={`${cell} text-right`}>{money(data.broughtForward)}</td>
                                </tr>
                            )}
                            {data.rows.map((r, n) => (
                                <tr key={n}>
                                    <td className={`${cell} whitespace-nowrap`}>{date(r.at)}</td>
                                    <td className={cell}>{r.text}</td>
                                    <td className={`${cell} text-right`}>{r.bill == null ? "" : money(r.bill)}</td>
                                    <td className={`${cell} text-right`}>{r.paid == null ? "" : money(r.paid)}</td>
                                    <td className={`${cell} text-right`}>{r.discount ? money(r.discount) : ""}</td>
                                    <td className={`${cell} text-right`}>{money(r.balance)}</td>
                                </tr>
                            ))}
                            {!data.rows.length && <tr><td className={`${cell} text-center`} colSpan={6}>No entries in this period</td></tr>}
                        </tbody>
                        <tfoot>
                            <tr className="font-bold">
                                <td className={cell} colSpan={2}>Total</td>
                                <td className={`${cell} text-right`}>{money(data.totals.bill)}</td>
                                <td className={`${cell} text-right`}>{money(data.totals.paid)}</td>
                                <td className={`${cell} text-right`}>{money(data.totals.discount)}</td>
                                <td className={`${cell} text-right`}>{money(data.closing)}</td>
                            </tr>
                        </tfoot>
                    </table>
                    <div className="text-sm mt-2 font-semibold">{`Amount due to the vendor: ${money(Math.max(0, data.closing))}${data.closing < 0 ? ` (advance ${money(-data.closing)})` : ""}`}</div>
                    <div className="flex justify-between mt-10 text-xs">
                        <div className="border-t border-black/50 pt-1 w-40 text-center">Vendor signature</div>
                        <div className="border-t border-black/50 pt-1 w-40 text-center">Authorised by</div>
                    </div>
                </div>
            )}
        </Page>
    );
};

export default SupplierStatement;
