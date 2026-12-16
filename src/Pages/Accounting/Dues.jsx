import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaArrowLeft } from "react-icons/fa";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { Badge, DataTable, ErrorBox, Page, Pager, Stat, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import { date, money } from "../../utils/format";
import DateFilter, { dateParams, todayFilter } from "../../Components/DateFilter";

const daysSince = (d) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000));

const Ledger = ({ customer, onBack }) => {
    const api = useAxiosSecure();
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["ledger", customer._id],
        queryFn: () => api.get(`/customers/${customer._id}/ledger`).then((r) => r.data),
    });
    if (isLoading) return <SkeletonTable />;
    if (error) return <ErrorBox error={error} retry={refetch} />;
    const t = data.totals;
    return (
        <div className="space-y-3">
            <div className="flex gap-2 items-center flex-wrap">
                <button className="btn btn-sm" onClick={onBack}>
                    <FaArrowLeft /> All dues
                </button>
                <b>
                    {customer.name} · {customer.phone}
                </b>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <Stat label="Billed" value={money(t.billed)} />
                <Stat label="Returned" value={money(t.returned)} />
                <Stat label="Paid (net)" value={money(t.paid - t.refunded)} />
                <Stat label="Due" value={money(t.due)} />
            </div>
            <p className="text-sm opacity-70">Open an invoice to collect a partial or full payment.</p>
            <DataTable
                rows={data.invoices}
                columns={[
                    { key: "invoiceNumber", label: "Invoice", render: (i) => <Link className="link" to={`/admin/invoices/${i.invoiceNumber}`}>{i.invoiceNumber}</Link> },
                    { key: "finalizedAt", label: "Date", render: (i) => (i.finalizedAt ? date(i.finalizedAt) : `${date(i.openingDate)} (old due)`) },
                    { key: "grandTotal", label: "Total", render: (i) => money(i.grandTotal) },
                    { key: "dueAmount", label: "Due", render: (i) => money(i.dueAmount) },
                    { key: "paymentStatus", label: "Status", render: (i) => <Badge status={i.paymentStatus} /> },
                ]}
            />
        </div>
    );
};

const Dues = () => {
    useDocTitle("Customer dues");
    const api = useAxiosSecure();
    const [term, setTerm] = useState("");
    const [q, setQ] = useState("");
    const [page, setPage] = useState(1);
    const [selected, setSelected] = useState(null);
    const [range, setRange] = useState(todayFilter()); // starts on dues of today's invoices

    useEffect(() => {
        const t = setTimeout(() => {
            setQ(term.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [term]);

    // the list loads by itself: everyone who owes money, biggest due first. Searching is optional.
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["customers-with-due", q, page, range.from, range.to],
        queryFn: () => api.get("/customers/with-due", { params: { q, page, limit: 20, ...dateParams(range) } }).then((r) => r.data),
        enabled: !selected,
        placeholderData: (previous) => previous,
    });

    if (selected) {
        return (
            <Page title="Customer ledger">
                <Ledger customer={selected} onBack={() => setSelected(null)} />
            </Page>
        );
    }

    return (
        <Page
            title="Customer dues"
            actions={
                <input
                    className="input input-bordered input-sm w-full sm:w-64"
                    placeholder="Filter by name or mobile (optional)"
                    aria-label="Filter customers with due"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                />
            }
        >
            <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }} />
            {isLoading ? (
                <SkeletonTable />
            ) : error ? (
                <ErrorBox error={error} retry={refetch} />
            ) : (
                <>
                    <div className="grid grid-cols-2 gap-3 max-w-md">
                        <Stat label="Total customer due" value={money(data.totalDue)} />
                        <Stat label="Customers with due" value={data.total} />
                    </div>
                    <DataTable
                        empty={q ? "No customer with due matches this search." : "No customer owes any money. 🎉"}
                        rows={data.items.map((c) => ({ ...c, _id: String(c._id) }))}
                        columns={[
                            { key: "name", label: "Customer" },
                            { key: "phone", label: "Mobile" },
                            { key: "primaryAddress", label: "Address" },
                            { key: "invoices", label: "Invoices" },
                            { key: "oldest", label: "Oldest invoice", render: (c) => `${date(c.oldest)} (${daysSince(c.oldest)} days)` },
                            { key: "due", label: "Due", render: (c) => <b className="text-error">{money(c.due)}</b> },
                            { key: "open", label: "", render: (c) => <button className="btn btn-primary btn-sm" onClick={() => setSelected(c)}>Open ledger</button> },
                        ]}
                    />
                    <Pager data={data} page={page} setPage={setPage} />
                </>
            )}
        </Page>
    );
};

export default Dues;
