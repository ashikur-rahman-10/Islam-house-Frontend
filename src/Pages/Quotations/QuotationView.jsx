import React, { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import useAuth from "../../Hooks/useAuth";
import useSite from "../../Hooks/useSite";
import useFeatures from "../../Hooks/useFeatures";
import { Badge, ErrorBox, Page, Spinner, act, askReason, confirm, useDocTitle } from "../../Components/Ui";
import QuotationSheet from "../../Components/QuotationSheet";
import PrintPortal from "../../Components/PrintPortal";
import { date, dateTime } from "../../utils/format";

const QuotationView = () => {
    useDocTitle("Quotation");
    const { id } = useParams();
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const { can } = usePermissions();
    const { user } = useAuth();
    const { company } = useSite();
    const { enabled } = useFeatures();
    const [payNow, setPayNow] = useState("");
    const { data: q, isLoading, error, refetch } = useQuery({ queryKey: ["quotation", id], queryFn: () => api.get(`/quotations/${id}`).then((r) => r.data) });

    if (isLoading) return <Spinner />;
    if (error) return <ErrorBox error={error} retry={refetch} />;

    const mine = String(q.createdBy) === String(user?._id);
    const approver = can("quotations.approve");
    const canAct = mine || approver;
    const run = async (action, body = {}, ok = "Updated") => {
        if (await act(() => api.post(`/quotations/${id}/${action}`, body).then((r) => r.data), ok)) { qc.invalidateQueries({ queryKey: ["quotation", id] }); qc.invalidateQueries({ queryKey: ["quotations"] }); }
    };
    const withReason = async (action, title) => { const reason = await askReason(title); if (reason) run(action, { reason }); };
    const convert = async () => {
        if (!(await confirm("Convert to an invoice?", "Stock is deducted now, at the prices on this quotation."))) return;
        const amount = Number(payNow);
        const r = await act(() => api.post(`/quotations/${id}/convert`, amount > 0 ? { payments: [{ method: "cash", amount }] } : {}).then((x) => x.data), "Invoice created");
        if (r) { qc.invalidateQueries({ queryKey: ["quotation", id] }); qc.invalidateQueries({ queryKey: ["quotations"] }); }
    };

    const buttons = [];
    if (q.status === "draft" && canAct) buttons.push(<Link key="e" to={`/admin/quotations/${id}/edit`} className="btn btn-sm">Edit</Link>, <button key="s" className="btn btn-sm btn-primary" onClick={() => run("submit", {}, "Sent for approval")}>Submit for approval</button>);
    if (q.status === "pending_approval") {
        if (canAct) buttons.push(<button key="w" className="btn btn-sm" onClick={() => run("withdraw")}>Withdraw</button>);
        if (approver) buttons.push(<button key="a" className="btn btn-sm btn-success" onClick={() => run("approve", {}, "Approved")}>Approve</button>, <button key="d" className="btn btn-sm btn-error btn-outline" onClick={() => withReason("decline", "Why is it declined?")}>Decline</button>);
    }
    if (q.status === "approved" && canAct) buttons.push(<button key="ac" className="btn btn-sm btn-success" onClick={() => run("accept", {}, "Marked accepted")}>Customer accepted</button>, <button key="r" className="btn btn-sm btn-error btn-outline" onClick={() => withReason("reject", "Why did the customer say no?")}>Customer rejected</button>);
    if (["draft", "pending_approval", "approved"].includes(q.status) && canAct) buttons.push(<button key="c" className="btn btn-sm btn-ghost" onClick={() => run("cancel")}>Cancel quotation</button>);

    const canHold = enabled("quotationReservation") && can("quotations.reserve");
    if (canHold && ["approved", "accepted"].includes(q.status) && !q.reservation) {
        buttons.push(<button key="rs" className="btn btn-sm btn-outline" onClick={() => run("reserve", {}, "Stock reserved")}>Reserve stock</button>);
    }
    if (canHold && q.reservation) {
        buttons.push(<button key="rl" className="btn btn-sm btn-outline" onClick={() => run("release", {}, "Stock released")}>Release stock</button>);
    }

    return (
        <Page title={`Quotation ${q.number}`} actions={<button className="btn btn-sm no-print" onClick={() => window.print()}>Print / save as PDF</button>}>
            {/* the project prints whatever sits inside .invoice-sheet (see styles/index.css); everything else is hidden on paper */}
            <div className="overflow-x-auto bg-base-200 rounded-box p-2 no-print-bg">
                <QuotationSheet q={q} company={company} />
                <PrintPortal><QuotationSheet q={q} company={company} /></PrintPortal>
            </div>

            {q.reservation && <div className="alert alert-info text-sm no-print">Stock is reserved for this quotation until {date(q.reservation.until)}. It is released automatically if the quotation is rejected, cancelled or expires.</div>}
            <div className="flex flex-wrap gap-2 no-print">{buttons}</div>
            {q.status === "accepted" && can("quotations.convert") && (
                <div className="bg-base-100 p-3 rounded-box flex flex-wrap items-end gap-2 no-print">
                    <label className="text-sm">Payment taken now (cash, optional)<input type="number" min="0" className="input input-bordered input-sm w-32 block" value={payNow} onChange={(e) => setPayNow(e.target.value)} /></label>
                    <button className="btn btn-primary btn-sm" onClick={convert}>Convert to invoice</button>
                    <span className="text-xs opacity-60">Leave it empty to invoice on credit (needs a registered customer).</span>
                </div>
            )}
            {q.convertedSaleId && <p className="text-sm no-print">Converted to an invoice. <Link className="link link-primary" to="/admin/invoices">Open invoices</Link></p>}
            <details className="bg-base-100 p-3 rounded-box no-print"><summary className="cursor-pointer text-sm font-medium">History</summary>
                <ul className="text-sm mt-2 grid gap-1">{q.history.map((h, n) => <li key={n}>{dateTime(h.at)} · {h.status.replace("_", " ")} {h.note && `· ${h.note}`}</li>)}</ul>
            </details>
        </Page>
    );
};

export default QuotationView;
