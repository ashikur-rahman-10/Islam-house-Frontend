import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaTrashAlt } from "react-icons/fa";
import toast from "react-hot-toast";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import BarcodeInput from "../../Components/BarcodeInput";
import CustomerPicker from "../../Components/POS/CustomerPicker";
import LoadingButton from "../../Components/LoadingButton";
import { createSale, getInvoice, lookupBook, searchBooks } from "../../api/posApi";
import { InvoicePrint } from "../../Components/InvoicePrint";
import { fetchPublicSettings } from "../../api/booksApi";
import { useDocTitle } from "../../Components/Ui";
import { errMsg, money, requestId } from "../../utils/format";
import useSite from "../../Hooks/useSite";
import usePermissions from "../../Hooks/usePermissions";
import useFeatures from "../../Hooks/useFeatures";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"];
const CART_KEY = "ihp_pos_cart_v1";
const blankPay = () => ({ method: "cash", amount: "", transactionReference: "" });

const POS = () => {
    useDocTitle("POS");
    const { L, catalog } = useSite();
    const { can } = usePermissions();
    const { enabled } = useFeatures();
    const canDiscount = can("discounts.apply");
    const canWholesale = enabled("wholesale") && can("pricing.wholesale");
    const canOverride = can("pricing.override");
    const [priceList, setPriceList] = useState("retail");
    const [source, setSource] = useState("shop"); // where the sale came from (shop counter, Facebook, Rokomari ...)
    const [orderMode, setOrderMode] = useState("amount"); // "amount" | "percent" (the server turns percentages into amounts and enforces the limit)
    const api = useAxiosSecure();
    const [cart, setCart] = useState(() => {
        try {
            return JSON.parse(sessionStorage.getItem(CART_KEY)) || [];
        } catch {
            return [];
        }
    });
    const [orderDiscount, setOrderDiscount] = useState(0);
    const [who, setWho] = useState({ customer: null }); // null customer = walk-in
    const [pays, setPays] = useState([blankPay()]);
    const [q, setQ] = useState("");
    const [results, setResults] = useState([]);
    const [busy, setBusy] = useState(false);
    const [saleError, setSaleError] = useState("");
    const [done, setDone] = useState(null); // { sale, token } - set ONLY after the server confirms
    const rid = useRef(requestId()); // same id on every retry of this sale => the server never creates a second invoice
    const pub = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings });
    const saved = useQuery({ queryKey: ["pos-receipt", done?.sale?.invoiceNumber], queryFn: () => getInvoice(api, done.sale.invoiceNumber), enabled: !!done });

    // the cart survives a refresh and a rejected sale
    useEffect(() => {
        try {
            sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch {
            /* storage unavailable */
        }
    }, [cart]);

    useEffect(() => {
        if (q.length < 2) {
            setResults([]);
            return undefined;
        }
        const t = setTimeout(() => searchBooks(api, q).then((r) => setResults(r.items)).catch(() => setResults([])), 250);
        return () => clearTimeout(t);
    }, [q, api]);

    const addBook = (b) =>
        setCart((cur) => {
            if (b.available <= 0) {
                toast.error(`${b.title} is out of stock`);
                return cur;
            }
            const f = cur.find((i) => i.bookId === b._id);
            if (f) return cur.map((i) => (i.bookId === b._id ? { ...i, quantity: Math.min(b.available, i.quantity + 1) } : i));
            return [...cur, { bookId: b._id, title: b.title, sku: b.sku, price: b.price, wholesalePrice: b.wholesalePrice ?? null, override: "", quantity: 1, discountAmount: 0, available: b.available }];
        });
    const scan = async (code) => {
        try {
            addBook(await lookupBook(api, code));
        } catch (e) {
            toast.error(errMsg(e));
        }
    };

    // price shown = typed override, else the chosen price list. The server recomputes it and is the only authority.
    const unit = (i) => (i.override !== "" && i.override != null ? Number(i.override) : priceList === "wholesale" ? i.wholesalePrice : i.price);
    const missingWholesale = priceList === "wholesale" && cart.some((i) => (i.override === "" || i.override == null) && i.wholesalePrice == null);
    // all money here is worked out in whole paisa, exactly like the server, so the screen and the invoice always agree to the paisa
    const cents = (n) => Math.round((Number(n) || 0) * 100);
    const subtotalC = useMemo(() => cart.reduce((sum, i) => sum + cents(unit(i)) * i.quantity, 0), [cart, priceList]); // eslint-disable-line react-hooks/exhaustive-deps
    const lineDiscC = (i) => (i.discountMode === "percent" ? Math.round((cents(unit(i)) * i.quantity * (Number(i.discountAmount) || 0)) / 100) : cents(i.discountAmount));
    const lineDiscOf = (i) => lineDiscC(i) / 100;
    const lineDiscTotalC = cart.reduce((sum, i) => sum + lineDiscC(i), 0);
    const orderDiscC = orderMode === "percent" ? Math.round(((subtotalC - lineDiscTotalC) * (Number(orderDiscount) || 0)) / 100) : cents(orderDiscount);
    const subtotal = subtotalC / 100;
    const lineDisc = lineDiscTotalC / 100;
    const orderDiscValue = orderDiscC / 100;
    const total = Math.max(0, subtotalC - lineDiscTotalC - orderDiscC) / 100;
    const paid = pays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const due = (cents(total) - cents(paid)) / 100;
    const walkIn = !who.customer;
    const blocked = busy || !cart.length || due < 0 || (due > 0 && walkIn) || missingWholesale;
    const hint = due > 0 && walkIn ? "Choose a registered customer to leave an amount due." : due < 0 ? "Payments are more than the total." : "";

    const finish = async () => {
        if (blocked) return;
        setBusy(true);
        setSaleError("");
        try {
            const body = {
                requestId: rid.current,
                ...(priceList === "wholesale" && { priceList }),
                ...(source !== "shop" && { source }),
                items: cart.map((i) => ({
                    bookId: i.bookId,
                    quantity: i.quantity,
                    ...(canOverride && i.override !== "" && i.override != null && { unitPriceOverride: Number(i.override) }),
                    ...(i.discountMode === "percent" ? { discountPercent: Number(i.discountAmount) || 0 } : { discountAmount: Number(i.discountAmount) || 0 }),
                })),
                ...(Number(orderDiscount) > 0 && (orderMode === "percent" ? { orderDiscountPercent: Number(orderDiscount) } : { orderDiscount: Number(orderDiscount) })),
                ...(who.customer && { customerId: who.customer._id, ...(who.addressIndex !== undefined && { addressIndex: who.addressIndex }) }),
                payments: pays.filter((p) => Number(p.amount) > 0).map((p) => ({
                    method: p.method,
                    amount: Number(p.amount),
                    ...(p.transactionReference && { transactionReference: p.transactionReference }),
                })),
            };
            const r = await createSale(api, body);
            sessionStorage.removeItem(CART_KEY);
            setDone({ sale: r.sale, token: r.verifyToken });
            toast.success(r.duplicate ? "This sale was already recorded" : "Sale completed");
        } catch (e) {
            // cart, customer and payments stay exactly as they were so the cashier can fix and retry
            setSaleError(errMsg(e));
            toast.error(errMsg(e));
        } finally {
            setBusy(false);
        }
    };

    const reset = () => {
        setCart([]);
        setPriceList("retail");
        setSource("shop");
        setOrderDiscount(0);
        setWho({ customer: null });
        setPays([blankPay()]);
        setDone(null);
        setSaleError("");
        rid.current = requestId();
    };

    if (done) {
        return (
            <div className="p-3 md:p-4 space-y-3">
                <div className="no-print flex flex-col sm:flex-row gap-2 sm:items-center">
                    <div className="alert alert-success flex-1">Invoice {done.sale.invoiceNumber} created</div>
                    <button className="btn btn-primary" onClick={reset}>
                        New sale
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <InvoicePrint
                        key={saved.data ? "full" : "quick"}
                        data={saved.data || { invoice: done.sale, payments: [], company: pub.data?.company || {}, currency: pub.data?.currency || "BDT", invoiceSettings: pub.data?.invoice || {}, catalog: { itemName: L.item } }}
                        token={done.token}
                        api={api}
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="grid lg:grid-cols-3 gap-4 p-3 md:p-4 pb-28 lg:pb-4">
            <div className="lg:col-span-2 space-y-3 min-w-0">
                <BarcodeInput onScan={scan} />
                <div className="relative">
                    <input className="input input-bordered w-full" placeholder={catalog.preset === "books" ? "…or search: title (Bangla / English / Banglish), author, SKU, ISBN" : `…or search by name, ${L.code}, SKU`} aria-label="Search books" value={q} onChange={(e) => setQ(e.target.value)} />
                    {results.length > 0 && (
                        <ul className="menu bg-base-100 shadow rounded-box absolute z-10 w-full max-h-72 overflow-auto">
                            {results.map((b) => (
                                <li key={b._id}>
                                    <button
                                        type="button"
                                        className="flex flex-wrap justify-between gap-1"
                                        onClick={() => {
                                            addBook(b);
                                            setQ("");
                                            setResults([]);
                                        }}
                                    >
                                        <span className="text-left">{b.title} <span className="opacity-60">{b.sku}</span></span>
                                        <span>{money(b.price)} · stock {b.available}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="space-y-2">
                    {cart.map((i) => (
                        <div key={i.bookId} className="bg-base-100 rounded-box p-3 shadow-sm">
                            <div className="flex justify-between gap-2">
                                <div className="min-w-0">
                                    <div className="font-medium break-words">{i.title}</div>
                                    <div className="text-xs opacity-60">{i.sku} · {unit(i) == null ? "no wholesale price" : money(unit(i))}</div>
                                </div>
                                <button type="button" className="btn btn-ghost btn-sm" aria-label={`Remove ${i.title}`} onClick={() => setCart(cart.filter((x) => x.bookId !== i.bookId))}>
                                    <FaTrashAlt />
                                </button>
                            </div>
                            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm">
                                <label className="flex items-center gap-1">
                                    Qty
                                    <input type="number" min="1" max={i.available} className="input input-bordered input-sm w-20" value={i.quantity}
                                        onChange={(e) => setCart(cart.map((x) => (x.bookId === i.bookId ? { ...x, quantity: Math.max(1, Math.min(i.available, Number(e.target.value) || 1)) } : x)))} />
                                </label>
                                {canOverride && (
                                    <label className="flex items-center gap-1">
                                        Price
                                        <input type="number" min="0" className="input input-bordered input-sm w-24" placeholder="change" value={i.override}
                                            onChange={(e) => setCart(cart.map((x) => (x.bookId === i.bookId ? { ...x, override: e.target.value } : x)))} />
                                    </label>
                                )}
                                {canDiscount && (
                                    <label className="flex items-center gap-1">
                                        Discount
                                        <input type="number" min="0" className="input input-bordered input-sm w-20" value={i.discountAmount}
                                            onChange={(e) => setCart(cart.map((x) => (x.bookId === i.bookId ? { ...x, discountAmount: e.target.value } : x)))} />
                                        <select className="select select-bordered select-sm" aria-label="Discount type" value={i.discountMode || "amount"}
                                            onChange={(e) => setCart(cart.map((x) => (x.bookId === i.bookId ? { ...x, discountMode: e.target.value } : x)))}>
                                            <option value="amount">৳</option>
                                            <option value="percent">%</option>
                                        </select>
                                    </label>
                                )}
                                <span className="ml-auto font-semibold">{money((unit(i) || 0) * i.quantity - lineDiscOf(i))}</span>
                            </div>
                        </div>
                    ))}
                    {!cart.length && <div className="text-center opacity-60 py-8 bg-base-100 rounded-box">Scan or search a {L.itemLower} to start</div>}
                </div>
            </div>

            <div className="space-y-3 min-w-0">
                <div className="bg-base-100 p-3 rounded-box space-y-2">
                    <div className="font-semibold">Customer</div>
                    <CustomerPicker value={who} onChange={setWho} />
                </div>

                <div className="bg-base-100 p-3 rounded-box space-y-2">
                    <div className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></div>
                    <label className="flex justify-between items-center gap-2">
                        <span>Sale from</span>
                        <select className="select select-bordered select-sm" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Where is this sale from?">
                            <option value="shop">Shop counter</option>
                            <option value="facebook">Facebook</option>
                            <option value="rokomari">Rokomari</option>
                            <option value="wafilife">Wafilife</option>
                            <option value="phone">Phone call</option>
                            <option value="other">Other</option>
                        </select>
                    </label>
                    {canWholesale && (
                        <label className="flex justify-between items-center gap-2">
                            <span>Price list</span>
                            <select className="select select-bordered select-sm" value={priceList} onChange={(e) => setPriceList(e.target.value)}>
                                <option value="retail">Retail</option>
                                <option value="wholesale">Wholesale / reseller</option>
                            </select>
                        </label>
                    )}
                    {missingWholesale && <p className="text-error text-xs">Some items have no wholesale price. Remove them or switch to retail.</p>}
                    {canDiscount && (
                        <label className="flex justify-between items-center gap-2">
                            <span>Bill discount</span>
                            <span className="flex gap-1">
                                <input type="number" min="0" className="input input-bordered input-sm w-24" value={orderDiscount} onChange={(e) => setOrderDiscount(e.target.value)} />
                                <select className="select select-bordered select-sm" aria-label="Bill discount type" value={orderMode} onChange={(e) => setOrderMode(e.target.value)}>
                                    <option value="amount">৳</option>
                                    <option value="percent">%</option>
                                </select>
                            </span>
                        </label>
                    )}
                    <div className="flex justify-between text-lg font-bold"><span>Total</span><span>{money(total)}</span></div>

                    <div className="font-semibold pt-2">Payments</div>
                    {pays.map((p, i) => (
                        <div key={i} className="space-y-1 border-t pt-2">
                            <div className="flex gap-1">
                                <select className="select select-bordered select-sm" aria-label="Payment method" value={p.method} onChange={(e) => setPays(pays.map((x, n) => (n === i ? { ...x, method: e.target.value } : x)))}>
                                    {METHODS.map((m) => <option key={m}>{m}</option>)}
                                </select>
                                <input type="number" min="0" inputMode="decimal" className="input input-bordered input-sm flex-1 min-w-0" placeholder="Amount" aria-label="Payment amount" value={p.amount} onChange={(e) => setPays(pays.map((x, n) => (n === i ? { ...x, amount: e.target.value } : x)))} />
                                {pays.length > 1 && <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove payment" onClick={() => setPays(pays.filter((_, n) => n !== i))}>✕</button>}
                            </div>
                            {p.method !== "cash" && (
                                <>
                                    <input className="input input-bordered input-sm w-full" placeholder="Transaction reference (required)" value={p.transactionReference} onChange={(e) => setPays(pays.map((x, n) => (n === i ? { ...x, transactionReference: e.target.value } : x)))} />
                                    <div className="text-xs opacity-60">Non-cash payments entered by sales staff are verified by a manager.</div>
                                </>
                            )}
                        </div>
                    ))}
                    <button type="button" className="btn btn-sm" onClick={() => setPays([...pays, blankPay()])}>+ Split payment</button>
                    <div className="flex justify-between"><span>Paid</span><span>{money(paid)}</span></div>
                    <div className={`flex justify-between font-bold ${due > 0 ? "text-error" : ""}`}>
                        <span>{due >= 0 ? "Due" : "Over-paid"}</span><span>{money(Math.abs(due))}</span>
                    </div>
                    {hint && <div className="text-xs text-error" role="alert">{hint}</div>}
                    {saleError && <div className="alert alert-error text-sm" role="alert">{saleError} — your cart is unchanged; you can fix it and try again.</div>}
                    <LoadingButton className="btn btn-primary w-full hidden lg:flex" loading={busy} loadingText="Processing sale…" disabled={blocked} onClick={finish}>
                        Complete sale
                    </LoadingButton>
                </div>
            </div>

            <div className="lg:hidden fixed bottom-0 inset-x-0 bg-base-100 shadow-[0_-2px_8px_rgba(0,0,0,.15)] p-3 flex items-center gap-3 z-20">
                <div className="flex-1 min-w-0">
                    <div className="text-xs opacity-70">{cart.reduce((s, i) => s + i.quantity, 0)} items · {walkIn ? "Walk-in" : who.customer.name}</div>
                    <div className="font-bold">{money(total)}{due > 0 && <span className="text-error text-sm"> (due {money(due)})</span>}</div>
                </div>
                <LoadingButton className="btn btn-primary" loading={busy} loadingText="Processing…" disabled={blocked} onClick={finish}>
                    Complete sale
                </LoadingButton>
            </div>
        </div>
    );
};

export default POS;
