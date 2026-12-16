import React, { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaFileInvoiceDollar, FaSearch } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Badge, DataTable, ErrorBox, Page, Pager, Spinner, Stat, useDocTitle } from "../../Components/Ui";
import DateFilter, { dateLabel, dateParams, todayFilter } from "../../Components/DateFilter";
import { date, money } from "../../utils/format";

const SellingInvoice = () => {
    useDocTitle("Selling Invoice");
    const api = useAxiosSecure();
    const [q, setQ] = useState("");
    const [dueOnly, setDueOnly] = useState(false);
    const [page, setPage] = useState(1);
    // by default only today's invoices are shown
    const [range, setRange] = useState(todayFilter());

    const filtered = !!(range.from && range.to);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["invoices", q, dueOnly, page, range.from, range.to],
        queryFn: () =>
            api
                .get("/invoices", { params: { q, page, ...(dueOnly && { dueOnly: "true" }), ...dateParams(range) } })
                .then((r) => r.data),
        keepPreviousData: true,
    });

    const label = dateLabel(range);
    const pageTotal = (data?.items || []).reduce((s, r) => s + (Number(r.grandTotal) || 0), 0);
    const pageDue = (data?.items || []).reduce((s, r) => s + (Number(r.dueAmount) || 0), 0);

    return (
        <Page title="Selling Invoice">
            <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }}>
                <label className="flex flex-col grow sm:grow-0">
                    <span className="label-text text-sm mb-1">Search</span>
                    <span className="relative">
                        <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
                        <input className="input input-bordered input-sm w-full sm:w-72 pl-9" placeholder="Invoice no / customer / phone" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
                    </span>
                </label>
                <label className="label cursor-pointer gap-2">
                    <span className="text-sm font-semibold">Due only</span>
                    <input type="checkbox" className="checkbox checkbox-sm checkbox-error" checked={dueOnly} onChange={(e) => { setDueOnly(e.target.checked); setPage(1); }} />
                </label>
            </DateFilter>

            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                        <Stat label="Showing" value={label} />
                        <Stat label="Invoices" value={data.total} />
                        <Stat label="Total on this page" value={money(pageTotal)} />
                        <Stat label="Due on this page" value={<span className={pageDue ? "text-error" : ""}>{money(pageDue)}</span>} />
                    </div>
                    <DataTable
                        rows={data.items}
                        empty={filtered ? `No invoices for ${label}` : "No invoices yet"}
                        columns={[
                            { key: "invoiceNumber", label: "Invoice", render: (r) => <Link className="link link-primary font-bold inline-flex items-center gap-1" to={`/admin/invoices/${r.invoiceNumber}`}><FaFileInvoiceDollar />{r.invoiceNumber}</Link> },
                            { key: "finalizedAt", label: "Date", render: (r) => date(r.finalizedAt) },
                            { key: "saleChannel", label: "Channel" },
                            { key: "customer", label: "Customer", render: (r) => r.customerSnapshot?.name || "Walk-in" },
                            { key: "grandTotal", label: "Total", render: (r) => <b>{money(r.grandTotal)}</b> },
                            { key: "dueAmount", label: "Due", render: (r) => <span className={r.dueAmount > 0 ? "text-error font-bold" : ""}>{money(r.dueAmount)}</span> },
                            { key: "paymentStatus", label: "Status", render: (r) => <Badge status={r.paymentStatus} /> },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default SellingInvoice;
