import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import { DataTable, ErrorBox, Page, Pager, Stat, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import DateFilter, { dateLabel, dateParams } from "../../Components/DateFilter";
import SupplierVoucher from "../../Components/Suppliers/SupplierVoucher";
import { fetchPublicSettings } from "../../api/booksApi";
import { date, dateTime, money } from "../../utils/format";

// Vendor payment history: filter by date, search by vendor name / payment no. / bill no., print the list.
const SupplierPayments = () => {
    useDocTitle("Vendor payment history");
    const api = useAxiosSecure();
    const { can } = usePermissions();
    const [page, setPage] = useState(1);
    const [range, setRange] = useState({ from: "", to: "", quick: "" }); // starts on "all time"
    const [search, setSearch] = useState("");
    const [term, setTerm] = useState("");
    const [openId, setOpenId] = useState(null);
    const [printRows, setPrintRows] = useState(null);
    const pub = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings });

    useEffect(() => {
        const t = setTimeout(() => { setTerm(search.trim()); setPage(1); }, 300);
        return () => clearTimeout(t);
    }, [search]);

    const params = { ...(term && { q: term }), ...dateParams(range) };
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["supplier-payments", "history", page, term, range.from, range.to],
        queryFn: () => api.get("/supplier-payments", { params: { page, ...params } }).then((r) => r.data),
    });

    // print = everything that matches the filters (not just this page)
    const printAll = async () => {
        const r = await api.get("/supplier-payments", { params: { ...params, all: "1" } }).then((x) => x.data);
        setPrintRows(r);
        setTimeout(() => window.print(), 150);
    };
    useEffect(() => {
        const clear = () => setPrintRows(null);
        window.addEventListener("afterprint", clear);
        return () => window.removeEventListener("afterprint", clear);
    }, []);

    const co = pub.data?.company || {};
    return (
        <Page
            title="Vendor payment history"
            actions={
                <>
                    <input className="input input-bordered input-sm w-60" placeholder="Search vendor / payment no. / bill no." aria-label="Search vendor payments" value={search} onChange={(e) => setSearch(e.target.value)} />
                    <button type="button" className="btn btn-sm" onClick={printAll} disabled={!data?.total}>Print list</button>
                    {can("supplierPayments.add") && <Link to="/admin/supplier-payments/new" className="btn btn-primary btn-sm">+ Add payment</Link>}
                </>
            }
        >
            <div className="no-print space-y-4">
                <DateFilter value={range} onChange={(v) => { setRange(v); setPage(1); }} />
                {isLoading ? (
                    <SkeletonTable />
                ) : error ? (
                    <ErrorBox error={error} retry={refetch} />
                ) : (
                    <>
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 max-w-3xl">
                            <Stat label={dateLabel(range)} value={`${data.total}`} hint="Payments" />
                            <Stat label="Total paid" value={money(data.paidTotal)} />
                            <Stat label="Total discount" value={money(data.discountTotal)} />
                        </div>
                        <DataTable
                            rows={data.items}
                            columns={[
                                { key: "paymentNumber", label: "Payment no.", render: (p) => <button type="button" className="link link-primary font-medium" onClick={() => setOpenId(p._id)}>{p.paymentNumber}</button> },
                                { key: "paidAt", label: "Date & time", render: (p) => dateTime(p.paidAt) },
                                { key: "supplierName", label: "Vendor", render: (p) => <Link className="link" to={`/admin/suppliers/${p.supplierId}`}>{p.supplierName}</Link> },
                                { key: "billNumber", label: "Bill no." },
                                { key: "billDate", label: "Bill date", render: (p) => (p.billDate ? date(p.billDate) : "") },
                                { key: "amount", label: "Paid", render: (p) => money(p.amount) },
                                { key: "discount", label: "Discount", render: (p) => money(p.discount || 0) },
                                { key: "method", label: "Method" },
                                { key: "createdByName", label: "By" },
                            ]}
                        />
                        <Pager data={data} page={page} setPage={setPage} />
                    </>
                )}
            </div>

            {/* the printed copy: only this is visible on paper */}
            {printRows && (
                <div className="hidden print:block print-area bg-white text-black p-4">
                    <div className="text-center mb-2">
                        <div className="text-lg font-bold">{co.name}</div>
                        <div className="font-semibold">Vendor payment history</div>
                        <div className="text-xs">{dateLabel(range)}{term ? ` · search: ${term}` : ""} · printed {dateTime(new Date())}</div>
                    </div>
                    <table>
                        <thead><tr><th>Payment no.</th><th>Date & time</th><th>Vendor</th><th>Bill no.</th><th className="num">Paid</th><th className="num">Discount</th><th>Method</th></tr></thead>
                        <tbody>
                            {printRows.items.map((p) => (
                                <tr key={p._id}><td>{p.paymentNumber}</td><td>{dateTime(p.paidAt)}</td><td>{p.supplierName}</td><td>{p.billNumber}</td><td className="num">{money(p.amount)}</td><td className="num">{money(p.discount || 0)}</td><td>{p.method}</td></tr>
                            ))}
                        </tbody>
                        <tfoot><tr className="font-bold"><td colSpan={4}>{`Total (${printRows.total} payments)`}</td><td className="num">{money(printRows.paidTotal)}</td><td className="num">{money(printRows.discountTotal)}</td><td /></tr></tfoot>
                    </table>
                </div>
            )}
            {openId && <SupplierVoucher id={openId} onClose={() => setOpenId(null)} />}
        </Page>
    );
};

export default SupplierPayments;
