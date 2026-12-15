import React, { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import usePermissions from "../../Hooks/usePermissions";
import useFeatures from "../../Hooks/useFeatures";
import { searchBooks, searchCustomers } from "../../api/posApi";
import { Field, Page, Spinner, act, useDocTitle } from "../../Components/Ui";
import { money, requestId } from "../../utils/format";

const plusDays = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

const QuotationForm = () => {
    useDocTitle("Quotation");
    const { id } = useParams();
    const api = useAxiosSecure();
    const nav = useNavigate();
    const { can } = usePermissions();
    const { enabled } = useFeatures();
    const rid = useRef(requestId());
    const [items, setItems] = useState([]);
    const [customer, setCustomer] = useState(null);
    const [bookQ, setBookQ] = useState("");
    const [custQ, setCustQ] = useState("");
    const [hits, setHits] = useState([]);
    const [custHits, setCustHits] = useState([]);
    const wholesale = enabled("wholesale") && can("pricing.wholesale");
    const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
        defaultValues: { priceList: "retail", validUntil: plusDays(14), customerName: "", customerPhone: "", notes: "", orderDiscount: 0 },
    });

    const existing = useQuery({
        queryKey: ["quotation", id],
        enabled: !!id,
        queryFn: () => api.get(`/quotations/${id}`).then((r) => r.data),
    });
    const loaded = useRef(false);
    if (existing.data && !loaded.current) {
        loaded.current = true;
        const q = existing.data;
        reset({ priceList: q.priceList, validUntil: new Date(q.validUntil).toISOString().slice(0, 10), customerName: q.customerId ? "" : q.customerSnapshot?.name, customerPhone: q.customerId ? "" : q.customerSnapshot?.phone, notes: q.notes, orderDiscount: q.orderDiscount });
        setItems(q.lines.map((l) => ({ bookId: l.bookId, title: l.titleSnapshot, sku: l.skuSnapshot, quantity: l.quantity, discountAmount: l.discountAmount })));
        if (q.customerId) setCustomer({ _id: q.customerId, name: q.customerSnapshot?.name, phone: q.customerSnapshot?.phone });
    }

    const findBooks = async (text) => {
        setBookQ(text);
        setHits(text.trim().length > 1 ? (await searchBooks(api, text)).items : []);
    };
    const findCustomers = async (text) => {
        setCustQ(text);
        setCustHits(text.trim().length > 1 ? (await searchCustomers(api, text)).items || [] : []);
    };
    const addBook = (b) => {
        setItems((cur) => (cur.some((x) => x.bookId === b._id) ? cur : [...cur, { bookId: b._id, title: b.title, sku: b.sku, quantity: 1, discountAmount: 0 }]));
        setBookQ(""); setHits([]);
    };

    const save = async (form) => {
        if (!items.length) return;
        const body = {
            priceList: form.priceList,
            items: items.map((i) => ({ bookId: i.bookId, quantity: Number(i.quantity) || 1, ...(can("discounts.apply") && Number(i.discountAmount) > 0 && { discountAmount: Number(i.discountAmount) }) })),
            validUntil: new Date(`${form.validUntil}T23:59:59`),
            notes: form.notes,
            ...(Number(form.orderDiscount) > 0 && can("discounts.apply") && { orderDiscount: Number(form.orderDiscount) }),
            ...(customer ? { customerId: customer._id } : { customerName: form.customerName, customerPhone: form.customerPhone }),
        };
        const r = await act(() => (id ? api.patch(`/quotations/${id}`, body) : api.post("/quotations", { ...body, requestId: rid.current })).then((x) => x.data), "Quotation saved");
        if (r) nav(`/admin/quotations/${r._id}`);
    };

    if (id && existing.isLoading) return <Spinner />;
    return (
        <Page title={id ? "Edit quotation" : "New quotation"}>
            <p className="text-sm opacity-70">Prices are taken from the price list when you save and stay fixed afterwards. No stock is used until the quotation becomes an invoice.</p>
            <form onSubmit={handleSubmit(save)} className="grid gap-3">
                <div className="bg-base-100 p-3 rounded-box grid gap-2 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                        {customer ? (
                            <div className="flex items-center gap-2"><span className="font-medium">{customer.name}</span><span className="opacity-60">{customer.phone}</span><button type="button" className="btn btn-xs" onClick={() => setCustomer(null)}>Change</button></div>
                        ) : (
                            <>
                                <Field label="Find a registered customer (optional)"><input className="input input-bordered w-full" value={custQ} onChange={(e) => findCustomers(e.target.value)} placeholder="Name or mobile" /></Field>
                                {custHits.map((c) => <button type="button" key={c._id} className="btn btn-ghost btn-sm justify-start w-full min-h-11" onClick={() => { setCustomer(c); setCustQ(""); setCustHits([]); }}>{c.name} · {c.phone}</button>)}
                            </>
                        )}
                    </div>
                    {!customer && (
                        <>
                            <Field label="Or type the person's name" error={errors.customerName?.message}><input className="input input-bordered w-full" {...register("customerName")} /></Field>
                            <Field label="Mobile"><input className="input input-bordered w-full" {...register("customerPhone")} /></Field>
                        </>
                    )}
                    <Field label="Valid until" error={errors.validUntil?.message}><input type="date" className="input input-bordered w-full" {...register("validUntil", { required: "Required" })} /></Field>
                    {wholesale && (
                        <Field label="Price list"><select className="select select-bordered w-full" {...register("priceList")}><option value="retail">Retail</option><option value="wholesale">Wholesale / reseller</option></select></Field>
                    )}
                </div>

                <div className="bg-base-100 p-3 rounded-box grid gap-2">
                    <Field label="Add an item"><input className="input input-bordered w-full" value={bookQ} onChange={(e) => findBooks(e.target.value)} placeholder="Name or SKU" /></Field>
                    {hits.map((b) => <button type="button" key={b._id} className="btn btn-ghost btn-sm justify-start min-h-11" onClick={() => addBook(b)}>{b.title} <span className="opacity-60">{b.sku}</span> <span className="ml-auto">{money(b.price)}</span></button>)}
                    {items.map((i) => (
                        <div key={i.bookId} className="flex flex-wrap items-center gap-2 border-t border-base-200 pt-2">
                            <span className="flex-1 min-w-40">{i.title}</span>
                            <label className="flex items-center gap-1 text-sm">Qty<input type="number" min="1" className="input input-bordered input-sm w-20" value={i.quantity} onChange={(e) => setItems(items.map((x) => (x.bookId === i.bookId ? { ...x, quantity: e.target.value } : x)))} /></label>
                            {can("discounts.apply") && <label className="flex items-center gap-1 text-sm">Discount<input type="number" min="0" className="input input-bordered input-sm w-24" value={i.discountAmount} onChange={(e) => setItems(items.map((x) => (x.bookId === i.bookId ? { ...x, discountAmount: e.target.value } : x)))} /></label>}
                            <button type="button" className="btn btn-xs btn-ghost min-h-8" onClick={() => setItems(items.filter((x) => x.bookId !== i.bookId))}>Remove</button>
                        </div>
                    ))}
                    {!items.length && <p className="text-sm opacity-60">No items yet.</p>}
                    {can("discounts.apply") && <Field label="Extra discount on the whole quotation"><input type="number" min="0" className="input input-bordered w-40" {...register("orderDiscount")} /></Field>}
                    <Field label="Notes (printed on the quotation)"><textarea className="textarea textarea-bordered w-full" rows={2} {...register("notes")} /></Field>
                </div>
                <div className="flex justify-end"><button className="btn btn-primary" disabled={isSubmitting || !items.length}>{isSubmitting ? "Saving…" : "Save quotation"}</button></div>
            </form>
        </Page>
    );
};

export default QuotationForm;
