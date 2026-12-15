import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { ErrorBox, Page, Spinner, act, useDocTitle } from "../../Components/Ui";
import PeriodPicker, { DEFAULT_PERIOD, rangeOf } from "../../Components/PeriodPicker";
import { downloadReport, report } from "../../api/reportsApi";
import { money } from "../../utils/format";

const SOURCE = { shop: "Shop counter", website: "Website orders", facebook: "Facebook", rokomari: "Rokomari", wafilife: "Wafilife", phone: "Phone call", other: "Other" };
const CATEGORY = { rights: "Author rights / writing fee", composing: "Composing & design", proofreading: "Proofreading / editing", paper: "Paper", plate: "Plate / film", printing: "Printing", cutting: "Cutting", binding: "Binding", cover: "Cover / lamination", transport: "Transport to shop", other: "Other" };

// one line of the statement: label on the left, amount on the right
const Row = ({ label, value, bold, sign, note }) => (
    <div className={`flex justify-between gap-3 py-1 ${bold ? "font-bold border-t border-base-300 mt-1 pt-2" : ""}`}>
        <span>{sign ? <span className="opacity-60 mr-1">{sign}</span> : null}{label}{note && <span className="block text-xs font-normal opacity-60">{note}</span>}</span>
        <span className={bold && value < 0 ? "text-error" : bold && value > 0 ? "text-success" : ""}>{money(value)}</span>
    </div>
);
const Card = ({ title, hint, children }) => (
    <section className="bg-base-100 rounded-box p-4 space-y-1 break-inside-avoid">
        <h2 className="font-semibold text-lg">{title}</h2>
        {hint && <p className="text-xs opacity-60 pb-1">{hint}</p>}
        {children}
    </section>
);
const List = ({ title, rows, label }) => !rows?.length ? null : (
    <Card title={title}>{rows.map((r, i) => <Row key={i} label={label(r)} value={r.amount} />)}</Card>
);

const Statement = () => {
    useDocTitle("Income and expense");
    const api = useAxiosSecure();
    const [period, setPeriod] = useState({ ...DEFAULT_PERIOD });
    const range = rangeOf(period);
    const { data, isLoading, error, refetch } = useQuery({ queryKey: ["statement", range.from, range.to], queryFn: () => report(api, "statement", { from: range.from, to: range.to }) });
    const s = data?.summary;

    return (
        <Page
            title="Income and expense"
            actions={(
                <>
                    <button className="btn btn-sm no-print" onClick={() => window.print()}>Print</button>
                    <button className="btn btn-sm no-print" onClick={() => act(() => downloadReport(api, "statement", { from: range.from, to: range.to }, `income-expense-${range.from}-${range.to}`), "Downloaded")}>Excel</button>
                </>
            )}
        >
            <PeriodPicker value={period} onChange={setPeriod} />
            <p className="text-sm opacity-70">{range.label}: {range.from} to {range.to}. Pick "This year" at the end of the year to see the whole year.</p>
            {isLoading ? <Spinner /> : error ? <ErrorBox error={error} retry={refetch} /> : (
                <div className="grid lg:grid-cols-2 gap-4">
                    <Card title="1. Did we earn a profit?" hint="What we sold, minus what the books cost us, minus running costs.">
                        <Row label="Books sold (after discounts and returns)" value={s.netSales} />
                        <Row label="Delivery charges collected" value={s.deliveryIncome} sign="+" />
                        <Row label="Cost of the books we sold" value={s.cogs} sign="−" note="What it cost to make or buy exactly those copies" />
                        <Row label="Profit on books" value={s.grossProfit} bold />
                        <Row label="Running expenses (rent, salary, bills, courier, marketing...)" value={s.expenses} sign="−" />
                        <Row label="Profit for the period" value={s.profit} bold />
                        <Row label="Owner took out" value={s.ownerWithdrawals} sign="−" note="Not a business expense" />
                        <Row label="Left in the business" value={s.profitAfterWithdrawals} bold />
                    </Card>

                    <Card title="2. Money in and out" hint="Actual money that moved. Paying for paper or printing is money out, but it is not a loss: it is the cost of the books until they are sold.">
                        <Row label="Money received from customers" value={s.cashIn} />
                        <Row label="Paid for expenses" value={s.cashOutExpenses} sign="−" />
                        <Row label="Paid to suppliers and workshops" value={s.cashOutVendors} sign="−" />
                        <Row label="Owner took out" value={s.cashOutWithdrawals} sign="−" />
                        <Row label="Money increased / (decreased) by" value={s.cashChange} bold />
                    </Card>

                    <Card title="3. Where things stand today" hint="These are today's balances, not for the chosen dates.">
                        <Row label="Books in stock (at cost)" value={s.stockValue} />
                        <Row label="Customers still owe us" value={s.customerDue} />
                        <Row label="We still owe suppliers and workshops" value={s.owedToSuppliers} />
                        {s.supplierAdvance > 0 && <Row label="Paid to suppliers in advance" value={s.supplierAdvance} />}
                        <Row label="Spent on making books in this period" value={s.productionSpent} note="Shown for information; not taken off profit until the books are sold" />
                    </Card>

                    <List title="Running expenses by type" rows={data.tables.expensesByCategory} label={(r) => `${r.category} (${r.count})`} />
                    <List title="Sales by where they came from" rows={data.tables.salesBySource} label={(r) => `${SOURCE[r.source] || r.source} (${r.invoices} bills)`} />
                    <List title="Book-making costs by type" rows={data.tables.productionByCategory} label={(r) => CATEGORY[r.category] || r.category} />
                    {data.tables.previousMonths.length > 0 && (
                        <Card title={`Sales from the old software (${money(s.previousSales)})`} hint="Kept for comparison. Not included in the profit above.">
                            {data.tables.previousMonths.map((r) => <Row key={r.month} label={r.month} value={r.amount} />)}
                        </Card>
                    )}
                    <ul className="lg:col-span-2 text-xs opacity-60 list-disc pl-5 space-y-1">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                </div>
            )}
        </Page>
    );
};

export default Statement;
