import React, { useEffect } from "react";
import Swal from "sweetalert2";
import toast from "react-hot-toast";
import { errMsg } from "../utils/format";
import { SkeletonTable } from "./Skeleton";
import { beginSaving, endSaving } from "./SavingBar";
import useSite from "../Hooks/useSite";
import { tr } from "../Providers/LangProvider";

// Page-level loading: skeleton placeholders instead of a blocking full-screen loader
export const Spinner = () => <SkeletonTable />;

export const ErrorBox = ({ error, retry }) => (
    <div role="alert" className="alert alert-error my-4">
        <span>{errMsg(error)}</span>
        {retry && (
            <button className="btn btn-sm allow-while-saving" onClick={retry}>
                Retry
            </button>
        )}
    </div>
);

export const Page = ({ title, actions, children }) => (
    <div className="p-4 md:p-6 space-y-4 max-w-full">
        <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-xl md:text-2xl font-bold">{title}</h1>
            <div className="flex gap-2 flex-wrap items-center max-w-full [&>select]:w-auto [&>select]:min-w-44">{actions}</div>
        </div>
        {children}
    </div>
);

export const Field = ({ label, error, children }) => (
    <label className="flex flex-col w-full">
        <span className="label-text text-sm mb-1">{label}</span>
        {children}
        {error && (
            <span className="text-error text-xs mt-1" role="alert">
                {error}
            </span>
        )}
    </label>
);

export const Stat = ({ label, value, hint }) => (
    <div className="stat bg-base-100 rounded-box shadow min-w-0 px-4 py-3">
        <div className="stat-title text-xs sm:text-sm">{label}</div>
        <div className="stat-value text-xl sm:text-2xl break-words">{value}</div>
        {hint && <div className="stat-desc">{hint}</div>}
    </div>
);

export const Pager = ({ data, page, setPage }) =>
    data && data.pages > 1 ? (
        <div className="join">
            <button className="join-item btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                «
            </button>
            <button className="join-item btn btn-sm">
                Page {page} / {data.pages}
            </button>
            <button className="join-item btn btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>
                »
            </button>
        </div>
    ) : null;

const BADGE = {
    paid: "success", verified: "success", delivered: "success", received: "success", active: "success", in_stock: "success", approved: "success", accepted: "success",
    partial: "warning", pending: "warning", low_stock: "warning", pending_approval: "warning",
    placed: "info", confirmed: "info", processing: "info", shipped: "info", ordered: "info", converted: "info", scheduled: "info",
    unpaid: "error", cancelled: "error", rejected: "error", out_of_stock: "error", returned: "error", voided: "error", disabled: "error", expired: "error",
    inactive: "neutral", archived: "neutral", draft: "neutral",
};
const BADGE_TEXT = { in_stock: "In stock", out_of_stock: "Out of stock", low_stock: "Low stock" };
// "out_of_stock" -> "Out of stock" (every underscore, first letter capital)
export const badgeText = (status) => BADGE_TEXT[status] || (String(status).replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()));
export const Badge = ({ status }) => (
    <span className={`badge badge-${BADGE[status] || "neutral"} badge-sm whitespace-nowrap`}>
        {badgeText(status)}
    </span>
);

// Table on tablets/desktops; stacked cards on phones (no sideways scrolling).
// columns = [{ key, label, render?, className? }]; a column with an empty label is treated as the row's actions.
export const DataTable = ({ columns, rows, empty = "No records found" }) => {
    const dataCols = columns.filter((c) => c.label);
    const actionCols = columns.filter((c) => !c.label);
    const cell = (c, r) => (c.render ? c.render(r) : r[c.key]);
    return (
        <>
            <div className="hidden md:block overflow-x-auto bg-base-100 rounded-box shadow">
                <table className="table table-sm">
                    <thead>
                        <tr>
                            {columns.map((c) => (
                                <th key={c.key} className={c.className}>
                                    {c.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {rows?.length ? (
                            rows.map((r, i) => (
                                <tr key={r._id || r.id || i}>
                                    {columns.map((c) => (
                                        <td key={c.key} className={c.className}>
                                            {cell(c, r)}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={columns.length} className="text-center opacity-60 py-6">
                                    {empty}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="md:hidden space-y-2" data-testid="card-list">
                {rows?.length ? (
                    rows.map((r, i) => (
                        <div key={r._id || r.id || i} className="bg-base-100 rounded-box shadow p-3 space-y-1 text-sm">
                            {dataCols.map((c) => (
                                <div key={c.key} className="flex justify-between gap-3">
                                    <span className="opacity-60 shrink-0">{c.label}</span>
                                    <span className="text-right break-words min-w-0">{cell(c, r)}</span>
                                </div>
                            ))}
                            {actionCols.length > 0 && (
                                <div className="flex gap-2 flex-wrap pt-1">
                                    {actionCols.map((c) => (
                                        <React.Fragment key={c.key}>{cell(c, r)}</React.Fragment>
                                    ))}
                                </div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="text-center opacity-60 py-6 bg-base-100 rounded-box">{empty}</div>
                )}
            </div>
        </>
    );
};

export const confirm = async (title, text, confirmText = "Yes, continue") =>
    (await Swal.fire({ title, text, icon: "question", showCancelButton: true, confirmButtonText: confirmText })).isConfirmed;

export const askReason = async (title) => {
    const r = await Swal.fire({
        title, input: "text", inputAttributes: { maxlength: 300 }, showCancelButton: true,
        inputValidator: (v) => (!v || v.trim().length < 3 ? "Please enter a reason (3+ characters)" : undefined),
    });
    return r.isConfirmed ? r.value.trim() : null;
};

// Runs a save/update/delete: top progress bar + other buttons inert while it runs (no double submits),
// success toast only after the server confirms, error toast otherwise. Returns the result or null.
export const act = async (fn, success = "Done") => {
    beginSaving();
    try {
        const result = await fn();
        toast.success(tr(success));
        return result;
    } catch (e) {
        toast.error(tr(errMsg(e)));
        return null;
    } finally {
        endSaving();
    }
};

export const useDocTitle = (t) => {
    const { name } = useSite();
    useEffect(() => {
        document.title = `${t} | ${name}`;
    }, [t, name]);
};
