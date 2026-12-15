import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import { DataTable, ErrorBox, Page, Spinner, act, askReason, useDocTitle } from "../../Components/Ui";
import LoadingButton from "../../Components/LoadingButton";
import { date, errMsg, money } from "../../utils/format";

// What each kind of old data needs. The sample file shows exactly the columns the person must keep.
const KINDS = {
    customer_dues: {
        title: "Customers who owe us",
        help: "One row for each customer who still owes money in the old software. The amount is added as a due you can collect later. It is NOT counted as a sale or profit.",
        columns: "name,phone,due,date,address,note",
        sample: "Rahim Store,01711111111,1500,2026-01-15,Mirpur Dhaka,Old due\nKarim Library,01822222222,3200,,,",
        fields: "name, phone (01XXXXXXXXX), due (amount). date, address and note are optional.",
    },
    supplier_balances: {
        title: "Suppliers and workshops (what we owe, or they owe us)",
        help: "One row for each supplier, press or workshop. Write the amount WE STILL HAVE TO PAY them as a plain number. If they owe us money, or we paid them in advance, write it with a minus sign (for example -4000). This replaces the opening balance of a supplier with the same name.",
        columns: "name,phone,balance",
        sample: "Paper House,01933333333,25000\nCity Binding,,-4000",
        fields: "name, balance. phone is optional.",
    },
    sales_history: {
        title: "Past sales (month by month)",
        help: "Total sales of each past month from the old software. These are only for the Income and expense statement and comparisons. They do not create invoices or change stock.",
        columns: "month,amount,note",
        sample: "2025-11,185000,\n2025-12,242500,Book fair month",
        fields: "month (like 2025-11), amount. note is optional.",
    },
};

// small CSV reader (handles quotes and commas inside quotes)
const parseCsv = (text) => {
    const rows = []; let row = []; let cur = ""; let quoted = false;
    for (let i = 0; i < text.length; i += 1) {
        const c = text[i];
        if (quoted) {
            if (c === "\"" && text[i + 1] === "\"") { cur += "\""; i += 1; } else if (c === "\"") quoted = false; else cur += c;
        } else if (c === "\"") quoted = true;
        else if (c === ",") { row.push(cur); cur = ""; } else if (c === "\n" || c === "\r") {
            if (c === "\r" && text[i + 1] === "\n") i += 1;
            row.push(cur); cur = "";
            if (row.some((x) => x.trim() !== "")) rows.push(row);
            row = [];
        } else cur += c;
    }
    row.push(cur);
    if (row.some((x) => x.trim() !== "")) rows.push(row);
    if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? "").trim()])));
};

const download = (name, content) => {
    const url = URL.createObjectURL(new Blob([content], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
};

const Importer = ({ kind, onSaved }) => {
    const api = useAxiosSecure();
    const k = KINDS[kind];
    const [text, setText] = useState("");
    const [result, setResult] = useState(null);
    const [busy, setBusy] = useState(false);
    const [problem, setProblem] = useState("");

    const check = async () => {
        setProblem(""); setBusy(true);
        try {
            const rows = parseCsv(text);
            if (!rows.length) { setProblem("Nothing to read yet. Paste the rows or choose your file, with the heading row first."); setResult(null); return; }
            const { data } = await api.post("/migration/import", { type: kind, rows, dryRun: true });
            setResult(data);
        } catch (e) {
            setProblem(errMsg(e));
        } finally {
            setBusy(false);
        }
    };
    const save = async () => {
        const data = await act(() => api.post("/migration/import", { type: kind, rows: parseCsv(text), dryRun: false }).then((r) => r.data), "Old data saved");
        if (data?.saved) { setText(""); setResult(null); onSaved(); }
    };
    const onFile = (e) => {
        const f = e.target.files?.[0];
        if (f) f.text().then((t) => { setText(t); setResult(null); });
    };

    return (
        <section className="bg-base-100 rounded-box p-4 space-y-3">
            <h2 className="font-semibold text-lg">{k.title}</h2>
            <p className="text-sm">{k.help}</p>
            <ol className="text-sm list-decimal pl-5 space-y-1">
                <li>Download the sample file and fill it with your old data (in Excel use File, Save As, CSV). Keep the heading row. Columns: {k.fields}</li>
                <li>Choose the file, or paste the rows below.</li>
                <li>Press "Check my data". Nothing is saved yet. Fix any problem shown, then press "Save".</li>
            </ol>
            <div className="flex flex-wrap gap-2 items-center">
                <button type="button" className="btn btn-sm" onClick={() => download(`${kind}-sample.csv`, `${k.columns}\n${k.sample}\n`)}>Download sample file</button>
                <input type="file" accept=".csv,text/csv" className="file-input file-input-bordered file-input-sm" onChange={onFile} aria-label="Choose your CSV file" />
            </div>
            <textarea className="textarea textarea-bordered w-full h-32 font-mono text-xs" placeholder={`${k.columns}\n${k.sample}`} value={text} onChange={(e) => { setText(e.target.value); setResult(null); }} aria-label="Rows of old data" />
            {problem && <div role="alert" className="alert alert-error text-sm">{problem}</div>}
            <div className="flex gap-2">
                <LoadingButton className="btn btn-primary btn-sm" loading={busy} loadingText="Checking…" onClick={check} disabled={!text.trim()}>Check my data</LoadingButton>
                {result && !result.errors.length && <button className="btn btn-success btn-sm" onClick={save}>Save {result.rows} rows</button>}
            </div>
            {result?.errors.length > 0 && (
                <div role="alert" className="alert alert-warning text-sm block">
                    <b>Nothing was saved. Please fix these rows and check again:</b>
                    <ul className="list-disc pl-5">{result.errors.map((x) => <li key={`${x.line}-${x.message}`}>Line {x.line}: {x.message}</li>)}</ul>
                </div>
            )}
            {result && !result.errors.length && (
                <div>
                    <p className="text-sm text-success mb-1">All {result.rows} rows look good. This is what will happen:</p>
                    <DataTable rows={result.preview} columns={[{ key: "name", label: "Name" }, { key: "phone", label: "Phone" }, { key: "amount", label: "Amount", render: (r) => money(r.amount) }, { key: "result", label: "What happens" }]} />
                </div>
            )}
        </section>
    );
};

// ---- what is already saved ----
const OpeningDues = () => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const q = useQuery({ queryKey: ["opening-dues"], queryFn: () => api.get("/migration/opening-dues").then((r) => r.data) });
    const cancel = async (r) => {
        const reason = await askReason(`Cancel the old due of ${r.customerSnapshot?.name}?`);
        if (reason && (await act(() => api.post(`/migration/opening-dues/${r._id}/cancel`, { reason }).then((x) => x.data), "Cancelled"))) qc.invalidateQueries({ queryKey: ["opening-dues"] });
    };
    if (q.isLoading) return <Spinner />;
    if (q.error) return <ErrorBox error={q.error} retry={q.refetch} />;
    return (
        <section className="space-y-2">
            <h2 className="font-semibold text-lg">Old dues already saved</h2>
            <p className="text-sm opacity-70">Collect these from Customer dues like any other due. A wrong one can be cancelled while nothing has been collected on it.</p>
            <DataTable
                rows={q.data.items}
                empty="Nothing saved yet"
                columns={[
                    { key: "invoiceNumber", label: "No." },
                    { key: "c", label: "Customer", render: (r) => `${r.customerSnapshot?.name} · ${r.customerSnapshot?.phone}` },
                    { key: "openingDate", label: "Date", render: (r) => date(r.openingDate) },
                    { key: "grandTotal", label: "Original due", render: (r) => money(r.grandTotal) },
                    { key: "dueAmount", label: "Still due", render: (r) => money(r.dueAmount) },
                    { key: "status", label: "Status", render: (r) => (r.status === "cancelled" ? "Cancelled" : r.paidAmount > 0 ? "Collecting" : "Open") },
                    { key: "act", label: "", render: (r) => (r.status === "finalized" && r.paidAmount === 0 ? <button className="btn btn-xs" onClick={() => cancel(r)}>Cancel</button> : null) },
                ]}
            />
        </section>
    );
};

const SupplierBalances = () => {
    const api = useAxiosSecure();
    const qc = useQueryClient();
    const q = useQuery({ queryKey: ["migration-suppliers"], queryFn: () => api.get("/migration/suppliers").then((r) => r.data) });
    const change = async (s) => {
        const input = window.prompt(`Opening balance for ${s.name}.\nType what we owe them as a number (use a minus sign if they owe us).`, String(s.openingBalance || 0));
        if (input === null) return;
        const balance = Number(input);
        if (!Number.isFinite(balance)) { window.alert("Please type a number."); return; }
        const reason = await askReason("Why is the balance changing?");
        if (reason && (await act(() => api.post("/migration/supplier-opening", { supplierId: s._id, balance, reason }).then((r) => r.data), "Balance changed"))) {
            qc.invalidateQueries({ queryKey: ["migration-suppliers"] });
            qc.invalidateQueries({ queryKey: ["suppliers"] });
        }
    };
    if (q.isLoading) return <Spinner />;
    if (q.error) return <ErrorBox error={q.error} retry={q.refetch} />;
    return (
        <section className="space-y-2">
            <h2 className="font-semibold text-lg">Supplier and workshop balances</h2>
            <p className="text-sm opacity-70">"Opening balance" is what we owed (or were owed) when you started. Later purchases, printing costs and payments are added on top of it automatically.</p>
            <DataTable
                rows={q.data}
                columns={[
                    { key: "name", label: "Name" },
                    { key: "openingBalance", label: "Opening balance", render: (s) => money(s.openingBalance || 0) },
                    { key: "outstanding", label: "We owe now", render: (s) => (s.advance > 0 ? `${money(s.advance)} paid in advance` : money(s.outstanding)) },
                    { key: "act", label: "", render: (s) => <button className="btn btn-xs" onClick={() => change(s)}>Correct opening balance</button> },
                ]}
            />
        </section>
    );
};

const History = () => {
    const api = useAxiosSecure();
    const q = useQuery({ queryKey: ["sales-history"], queryFn: () => api.get("/migration/sales-history").then((r) => r.data) });
    if (!q.data?.items?.length) return null;
    return (
        <section className="space-y-2">
            <h2 className="font-semibold text-lg">Past sales already saved</h2>
            <DataTable rows={q.data.items} columns={[{ key: "month", label: "Month" }, { key: "amount", label: "Sales", render: (r) => money(r.amount) }, { key: "note", label: "Note" }]} />
        </section>
    );
};

const MoveOldData = () => {
    useDocTitle("Move old data");
    const qc = useQueryClient();
    const [kind, setKind] = useState("customer_dues");
    const saved = () => ["opening-dues", "migration-suppliers", "sales-history", "suppliers", "customers-with-due"].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
    return (
        <Page title="Move data from the old software">
            <p className="text-sm max-w-3xl">Bring over what you still owe, what customers still owe you, and your old sales. Do each part once. The same file cannot be saved twice by mistake.</p>
            <div className="join flex-wrap" role="tablist">
                {Object.entries(KINDS).map(([id, v]) => <button key={id} role="tab" className={`btn btn-sm join-item ${kind === id ? "btn-primary" : ""}`} onClick={() => setKind(id)}>{v.title.split(" (")[0]}</button>)}
            </div>
            <Importer key={kind} kind={kind} onSaved={saved} />
            {kind === "customer_dues" && <OpeningDues />}
            {kind === "supplier_balances" && <SupplierBalances />}
            {kind === "sales_history" && <History />}
        </Page>
    );
};

export default MoveOldData;
