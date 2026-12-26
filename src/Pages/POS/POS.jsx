import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FaTrashAlt, FaPlus, FaKeyboard } from "react-icons/fa";
import toast from "react-hot-toast";
import { tr } from "../../Providers/LangProvider";
import useAxiosSecure from "../../Hooks/useAxiosSecure";
import CustomerPicker from "../../Components/POS/CustomerPicker";
import KeySelect from "../../Components/POS/KeySelect";
import LoadingButton from "../../Components/LoadingButton";
import { createSale, getInvoice, lookupBook, searchBooks } from "../../api/posApi";
import { InvoicePrint } from "../../Components/InvoicePrint";
import { fetchPublicSettings } from "../../api/booksApi";
import { useDocTitle } from "../../Components/Ui";
import { errMsg, money, requestId } from "../../utils/format";
import useSite from "../../Hooks/useSite";
import usePermissions from "../../Hooks/usePermissions";
import useFeatures from "../../Hooks/useFeatures";
import { roundDiscounted } from "../../utils/price";

const METHODS = ["cash", "bank", "bkash", "rocket", "nagad"];
const CART_KEY = "ihp_pos_cart_v1";
const AUTO_PRINT_KEY = "ihp_pos_auto_print";
const MODES = [
    { value: "amount", label: "৳ Taka" },
    { value: "percent", label: "% Percent" },
];
const METHOD_OPTIONS = METHODS.map((m) => ({ value: m, label: m }));
const blankPay = () => ({ method: "cash", amount: "", transactionReference: "" });

// every field has a black title above it, so the cashier always sees what a box is for
const Field = ({ title, className = "", children }) => (
    <label className={`flex flex-col gap-1 ${className}`}>
        <span className="pos-label">{title}</span>
        {children}
    </label>
);

const Card = ({ title, children }) => (
    <section className="pos-card space-y-3">
        {title && <h2 className="pos-title">{title}</h2>}
        {children}
    </section>
);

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
    const [hi, setHi] = useState(0); // highlighted search result (arrow keys)
    const [busy, setBusy] = useState(false);
    const [saleError, setSaleError] = useState("");
    const [done, setDone] = useState(null); // { sale, token } - set ONLY after the server confirms
    const [autoPrint, setAutoPrint] = useState(() => localStorage.getItem(AUTO_PRINT_KEY) !== "off");
    const rid = useRef(requestId()); // same id on every retry of this sale => the server never creates a second invoice
    const searchRef = useRef(null);
    const cartRef = useRef(null);
    const newSaleRef = useRef(null);
    const pendingFocus = useRef(null); // bookId whose Qty box should get the cursor once it exists
    const pub = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings });
    // the price box shows only when Settings allows it AND this person may change prices; otherwise only the set price is used
    const showPrice = canOverride && pub.data?.pos?.allowPriceChange === true;
    const saved = useQuery({ queryKey: ["pos-receipt", done?.sale?.invoiceNumber], queryFn: () => getInvoice(api, done.sale.invoiceNumber), enabled: !!done });

    // the cart survives a refresh and a rejected sale
    useEffect(() => {
        try {
            sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
        } catch {
            /* storage unavailable */
        }
    }, [cart]);

    // a bill kept from earlier gets today's MRP, so an old price is never shown
    useEffect(() => {
        const ids = cart.map((i) => i.bookId).join(",");
        if (!ids) return;
        api.get("/books/pos-prices", { params: { ids } })
            .then((r) => {
                const now = new Map(r.data.items.map((b) => [b._id, b.sellingPrice]));
                setCart((cur) => cur.map((i) => (now.has(i.bookId) ? { ...i, price: now.get(i.bookId) } : i)));
            })
            .catch(() => {});
    }, [api]); // eslint-disable-line react-hooks/exhaustive-deps

    // live search: a few letters are enough
    useEffect(() => {
        if (q.trim().length < 2) {
            setResults([]);
            return undefined;
        }
        const t = setTimeout(
            () =>
                searchBooks(api, q.trim())
                    .then((r) => {
                        setResults(r.items);
                        setHi(0);
                    })
                    .catch(() => setResults([])),
            200
        );
        return () => clearTimeout(t);
    }, [q, api]);

    // after a book is added the cursor jumps into its Quantity box, selected, so the cashier just types the number
    useEffect(() => {
        if (!pendingFocus.current) return;
        const el = cartRef.current?.querySelector(`[data-row="${pendingFocus.current}"] [data-field="qty"]`);
        if (el) {
            el.focus();
            el.select();
            pendingFocus.current = null;
        }
    }, [cart]);

    const focusSearch = useCallback(() => {
        searchRef.current?.focus();
        searchRef.current?.select();
    }, []);

    const addBook = (b) => {
        if (b.available <= 0) {
            toast.error(tr(`${b.title} is out of stock`));
            return false;
        }
        pendingFocus.current = b._id;
        setCart((cur) => {
            const f = cur.find((i) => i.bookId === b._id);
            if (f) return cur.map((i) => (i.bookId === b._id ? { ...i, quantity: Math.min(b.available, i.quantity + 1) } : i));
            return [...cur, { bookId: b._id, title: b.title, sku: b.sku, price: b.sellingPrice, cost: b.costPrice, wholesalePrice: b.wholesalePrice ?? null, override: "", quantity: 1, discountAmount: 0, available: b.available }];
        });
        return true;
    };
    const pick = (b) => {
        if (addBook(b)) {
            setQ("");
            setResults([]);
        }
    };
    const scan = async (code) => {
        try {
            if (addBook(await lookupBook(api, code))) setQ("");
        } catch (e) {
            toast.error(tr(errMsg(e)));
        }
    };

    // search box keys: ↑ ↓ choose, Enter adds (or scans an exact barcode/SKU), Esc clears
    const onSearchKey = (e) => {
        if (e.key === "ArrowDown" && results.length) {
            e.preventDefault();
            setHi((h) => (h + 1) % results.length);
        } else if (e.key === "ArrowUp" && results.length) {
            e.preventDefault();
            setHi((h) => (h - 1 + results.length) % results.length);
        } else if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            if (results.length) pick(results[hi] || results[0]);
            else if (q.trim()) scan(q.trim());
        } else if (e.key === "Escape") {
            setQ("");
            setResults([]);
        }
    };
    useEffect(() => {
        document.getElementById(`pos-res-${hi}`)?.scrollIntoView({ block: "nearest" });
    }, [hi]);

    // price shown = typed override, else the chosen price list. The server recomputes it and is the only authority.
    const unit = (i) => (showPrice && i.override !== "" && i.override != null ? Number(i.override) : priceList === "wholesale" ? i.wholesalePrice : i.price);
    const missingWholesale = priceList === "wholesale" && cart.some((i) => (!showPrice || i.override === "" || i.override == null) && i.wholesalePrice == null);
    // all money here is worked out in whole paisa, exactly like the server, so the screen and the invoice always agree to the paisa
    const cents = (n) => Math.round((Number(n) || 0) * 100);
    const subtotalC = useMemo(() => cart.reduce((sum, i) => sum + cents(unit(i)) * i.quantity, 0), [cart, priceList]); // eslint-disable-line react-hooks/exhaustive-deps
    // Discounts are worked out from the MRP and the result is rounded like everywhere else (298 -> 300, 302 stays 302).
    // A percent works on one copy, a taka amount on the whole line. The amounts below are what gets sent to the server.
    const lineDiscC = (i) => {
        const value = Number(i.discountAmount) || 0;
        const price = Number(unit(i)) || 0;
        if (!value) return 0;
        const gross = price * i.quantity;
        const net = i.discountMode === "percent" ? roundDiscounted(price, price * (1 - value / 100)) * i.quantity : roundDiscounted(gross, gross - value);
        return cents(gross) - cents(net);
    };
    const lineDiscOf = (i) => lineDiscC(i) / 100;
    const lineDiscTotalC = cart.reduce((sum, i) => sum + lineDiscC(i), 0);
    const afterLines = (subtotalC - lineDiscTotalC) / 100;
    const billValue = Number(orderDiscount) || 0;
    const orderDiscC = billValue ? cents(afterLines) - cents(roundDiscounted(afterLines, orderMode === "percent" ? afterLines * (1 - billValue / 100) : afterLines - billValue)) : 0;
    const subtotal = subtotalC / 100;
    const total = Math.max(0, subtotalC - lineDiscTotalC - orderDiscC) / 100;
    const paid = pays.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const due = (cents(total) - cents(paid)) / 100;
    const walkIn = !who.customer;
    const blocked = busy || !cart.length || due < 0 || (due > 0 && walkIn) || missingWholesale;
    const hint = due > 0 && walkIn ? "Choose a registered customer to leave an amount due." : due < 0 ? "Payments are more than the total." : "";

    const updateRow = (id, patch) => setCart((cur) => cur.map((x) => (x.bookId === id ? { ...x, ...patch } : x)));
    const removeRow = (id) => {
        setCart((cur) => cur.filter((x) => x.bookId !== id));
        focusSearch();
    };
    const updatePay = (n, patch) => setPays((cur) => cur.map((x, k) => (k === n ? { ...x, ...patch } : x)));

    // Enter inside a cart row = next box of the same row; after the last box = back to search (add another book)
    const nextInRow = (id, el) => {
        const fields = [...cartRef.current.querySelectorAll(`[data-row="${id}"] .pos-f`)];
        const next = fields[fields.indexOf(el) + 1];
        if (next) {
            next.focus();
            next.select?.();
        } else focusSearch();
    };
    const onRowKey = (e, id) => {
        if (e.key === "Delete" && e.ctrlKey) {
            e.preventDefault();
            removeRow(id);
            return;
        }
        if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
        e.preventDefault();
        nextInRow(id, e.currentTarget);
    };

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
                    ...(showPrice && i.override !== "" && i.override != null && { unitPriceOverride: Number(i.override) }),
                    discountAmount: lineDiscOf(i),
                })),
                ...(orderDiscC > 0 && { orderDiscount: orderDiscC / 100 }),
                ...(who.customer && { customerId: who.customer._id, ...(who.addressIndex !== undefined && { addressIndex: who.addressIndex }) }),
                payments: pays
                    .filter((p) => Number(p.amount) > 0)
                    .map((p) => ({
                        method: p.method,
                        amount: Number(p.amount),
                        ...(p.transactionReference && { transactionReference: p.transactionReference }),
                    })),
            };
            const r = await createSale(api, body);
            sessionStorage.removeItem(CART_KEY);
            setDone({ sale: r.sale, token: r.verifyToken });
            toast.success(tr(r.duplicate ? "This sale was already recorded" : "Sale completed"));
        } catch (e) {
            // cart, customer and payments stay exactly as they were so the cashier can fix and retry
            setSaleError(errMsg(e));
            toast.error(tr(errMsg(e)));
        } finally {
            setBusy(false);
        }
    };

    // Enter / Ctrl+Enter: if the sale cannot be saved yet, say why instead of doing nothing
    const tryFinish = () => {
        if (busy) return;
        if (blocked) {
            toast.error(tr(hint || (!cart.length ? `Add a ${L.itemLower} first` : missingWholesale ? "Some items have no wholesale price" : "Check the payment")));
            return;
        }
        finish();
    };

    const reset = useCallback(() => {
        setCart([]);
        setPriceList("retail");
        setSource("shop");
        setOrderDiscount(0);
        setWho({ customer: null });
        setPays([blankPay()]);
        setDone(null);
        setSaleError("");
        setQ("");
        rid.current = requestId();
    }, []);

    // the search box gets the cursor whenever a fresh sale starts
    useEffect(() => {
        if (!done) focusSearch();
    }, [done, focusSearch]);

    // shortcuts that work everywhere: F2 search · Ctrl+Enter complete sale
    const finishRef = useRef(null);
    useEffect(() => {
        finishRef.current = tryFinish;
    });
    useEffect(() => {
        if (done) return undefined;
        const onKey = (e) => {
            if (e.key === "F2") {
                e.preventDefault();
                focusSearch();
            } else if (e.key === "F3") {
                e.preventDefault();
                window.dispatchEvent(new Event("pos:focus-customer"));
            } else if (e.key === "F4") {
                e.preventDefault();
                document.getElementById("pos-pay-method-0")?.focus();
            } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                finishRef.current();
            }
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [done, focusSearch]);

    // after a sale: Enter (on the button) or N = new sale, P = print again
    useEffect(() => {
        if (!done) return undefined;
        newSaleRef.current?.focus();
        const onKey = (e) => {
            if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
            if (e.key.toLowerCase() === "n") reset();
            else if (e.key.toLowerCase() === "p") window.print();
        };
        window.addEventListener("keydown", onKey);
        const onAfter = () => newSaleRef.current?.focus();
        window.addEventListener("afterprint", onAfter);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("afterprint", onAfter);
        };
    }, [done, reset]);

    const toggleAutoPrint = (on) => {
        setAutoPrint(on);
        try {
            localStorage.setItem(AUTO_PRINT_KEY, on ? "on" : "off");
        } catch {
            /* storage unavailable */
        }
    };

    if (done) {
        const ready = !!saved.data || saved.isError; // wait for the full invoice (payments, QR) before the print window opens
        return (
            <div className="p-3 md:p-4 space-y-3 text-black" data-theme="light">
                <div className="no-print flex flex-col sm:flex-row gap-2 sm:items-center">
                    <div className="alert alert-success flex-1">{`Invoice ${done.sale.invoiceNumber} created`}</div>
                    <label className="flex items-center gap-2 cursor-pointer">
                        <input type="checkbox" className="checkbox checkbox-sm" checked={autoPrint} onChange={(e) => toggleAutoPrint(e.target.checked)} />
                        <span className="pos-label">Print automatically after save</span>
                    </label>
                    <button ref={newSaleRef} className="btn btn-primary" onClick={reset}>
                        New sale (N)
                    </button>
                </div>
                <div className="overflow-x-auto">
                    <InvoicePrint
                        key={saved.data ? "full" : "quick"}
                        data={saved.data || { invoice: done.sale, payments: [], company: pub.data?.company || {}, currency: pub.data?.currency || "BDT", invoiceSettings: pub.data?.invoice || {}, catalog: { itemName: L.item } }}
                        token={done.token}
                        api={api}
                        autoPrint={autoPrint && ready}
                    />
                </div>
            </div>
        );
    }

    const resultsOpen = results.length > 0 && q.trim().length >= 2;

    return (
        <div className="grid lg:grid-cols-3 gap-4 p-3 md:p-4 pb-28 lg:pb-4 text-black" data-theme="light">
            <div className="lg:col-span-2 space-y-3 min-w-0">
                <Card title={`1. Add ${L.itemLower}`}>
                    <Field title={catalog.preset === "books" ? "Search: title (Bangla / English / Banglish), author, SKU, ISBN, barcode" : `Search by name, ${L.code}, SKU or barcode`}>
                        <div className="relative">
                            <input
                                ref={searchRef}
                                className="input input-bordered w-full"
                                placeholder="Type 2-3 letters, ↑ ↓ to choose, Enter to add"
                                autoComplete="off"
                                role="combobox"
                                aria-expanded={resultsOpen}
                                aria-controls="pos-results"
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                onKeyDown={onSearchKey}
                            />
                            {resultsOpen && (
                                <ul id="pos-results" role="listbox" className="absolute z-10 w-full max-h-80 overflow-auto bg-white border border-base-300 shadow-lg rounded-box mt-1 p-1">
                                    {results.map((b, n) => (
                                        <li
                                            key={b._id}
                                            id={`pos-res-${n}`}
                                            role="option"
                                            aria-selected={n === hi}
                                            onMouseEnter={() => setHi(n)}
                                            onMouseDown={(e) => {
                                                e.preventDefault();
                                                pick(b);
                                            }}
                                            className={`flex flex-wrap justify-between gap-1 px-3 py-2 rounded-md cursor-pointer ${n === hi ? "bg-primary text-primary-content" : ""} ${b.available <= 0 ? "opacity-50" : ""}`}
                                        >
                                            <span className="text-left">
                                                {b.title} <span className="opacity-70 text-xs">{b.sku}</span>
                                            </span>
                                            <span className="text-sm">
                                                {`MRP ${money(b.sellingPrice)} · stock ${b.available}${b.costPrice > 0 ? ` · cost ${money(b.costPrice)}` : ""}`}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </Field>
                    <p className="text-xs flex items-center gap-1 text-black/70">
                        <FaKeyboard /> F2 search · F3 customer · F4 payment · ↑↓ choose · Enter add / next · Tab next box · Ctrl+Enter save sale
                    </p>
                </Card>

                <Card title={`2. ${L.item}s in this sale`}>
                    <div className="space-y-2" ref={cartRef}>
                        {cart.map((i, idx) => (
                            <div key={i.bookId} data-row={i.bookId} className="bg-base-200 rounded-box p-3">
                                <div className="flex justify-between gap-2">
                                    <div className="min-w-0">
                                        <div className="font-semibold break-words">
                                            {idx + 1}. {i.title}
                                        </div>
                                        <div className="text-xs text-black/70">
                                            {`${i.sku} · ${priceList === "wholesale" ? "Price" : "MRP"}: ${unit(i) == null ? "no wholesale price" : money(unit(i))} · In stock: ${i.available}${i.cost > 0 ? ` · Cost: ${money(i.cost)}` : ""}`}
                                        </div>
                                    </div>
                                    <button type="button" tabIndex={-1} className="btn btn-ghost btn-sm" aria-label={`Remove ${i.title}`} title="Remove (Ctrl+Delete)" onClick={() => removeRow(i.bookId)}>
                                        <FaTrashAlt />
                                    </button>
                                </div>
                                <div className="flex flex-wrap items-end gap-3 mt-2">
                                    <Field title="Quantity">
                                        <input
                                            type="number"
                                            min="1"
                                            max={i.available}
                                            data-field="qty"
                                            className="pos-f input input-bordered input-sm w-24"
                                            value={i.quantity}
                                            onKeyDown={(e) => onRowKey(e, i.bookId)}
                                            onFocus={(e) => e.target.select()}
                                            onChange={(e) => updateRow(i.bookId, { quantity: Math.max(1, Math.min(i.available, Number(e.target.value) || 1)) })}
                                        />
                                    </Field>
                                    {showPrice && (
                                        <Field title="Price (change)">
                                            <input
                                                type="number"
                                                min="0"
                                                className="pos-f input input-bordered input-sm w-28"
                                                placeholder={String(unit(i) ?? "")}
                                                value={i.override}
                                                onKeyDown={(e) => onRowKey(e, i.bookId)}
                                                onFocus={(e) => e.target.select()}
                                                onChange={(e) => updateRow(i.bookId, { override: e.target.value })}
                                            />
                                        </Field>
                                    )}
                                    {canDiscount && (
                                        <>
                                            <Field title="Discount">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    className="pos-f input input-bordered input-sm w-24"
                                                    value={i.discountAmount}
                                                    onKeyDown={(e) => onRowKey(e, i.bookId)}
                                                    onFocus={(e) => e.target.select()}
                                                    onChange={(e) => updateRow(i.bookId, { discountAmount: e.target.value })}
                                                />
                                            </Field>
                                            <Field title="Discount type">
                                                <KeySelect className="pos-f" ariaLabel="Discount type" options={MODES} value={i.discountMode || "amount"} onChange={(v) => updateRow(i.bookId, { discountMode: v })} onNext={(el) => nextInRow(i.bookId, el)} />
                                            </Field>
                                        </>
                                    )}
                                    <div className="ml-auto text-right">
                                        <div className="pos-label">Line total</div>
                                        <div className="font-bold text-lg">{money((unit(i) || 0) * i.quantity - lineDiscOf(i))}</div>
                                    </div>
                                </div>
                                {idx === cart.length - 1 && (
                                    <div className="flex flex-wrap gap-2 mt-3">
                                        <button type="button" className="btn btn-sm btn-outline" onClick={focusSearch}>
                                            <FaPlus /> {`Add another ${L.itemLower} (F2)`}
                                        </button>
                                        <button type="button" className="btn btn-sm btn-primary" onClick={() => window.dispatchEvent(new Event("pos:focus-customer"))}>
                                            Next: customer (F3) →
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                        {!cart.length && <div className="text-center text-black/70 py-8 bg-base-200 rounded-box">{`Search above (or scan a barcode) to add the first ${L.itemLower}`}</div>}
                    </div>
                </Card>
            </div>

            <div className="space-y-3 min-w-0">
                <Card title="3. Customer">
                    <CustomerPicker value={who} onChange={setWho} onPicked={() => setTimeout(() => document.getElementById("pos-pay-method-0")?.focus(), 60)} />
                </Card>

                <Card title="4. Bill & payment">
                    <div className="flex justify-between">
                        <span className="pos-label">Subtotal</span>
                        <span className="font-semibold">{money(subtotal)}</span>
                    </div>
                    <Field title="Sale from">
                        <select className="select select-bordered select-sm" value={source} onChange={(e) => setSource(e.target.value)}>
                            <option value="shop">Shop counter</option>
                            <option value="facebook">Facebook</option>
                            <option value="rokomari">Rokomari</option>
                            <option value="wafilife">Wafilife</option>
                            <option value="phone">Phone call</option>
                            <option value="other">Other</option>
                        </select>
                    </Field>
                    {canWholesale && (
                        <Field title="Price list">
                            <select className="select select-bordered select-sm" value={priceList} onChange={(e) => setPriceList(e.target.value)}>
                                <option value="retail">Retail</option>
                                <option value="wholesale">Wholesale / reseller</option>
                            </select>
                        </Field>
                    )}
                    {missingWholesale && <p className="text-error text-xs">Some items have no wholesale price. Remove them or switch to retail.</p>}
                    {canDiscount && (
                        <div className="flex gap-2 items-end">
                            <Field title="Bill discount" className="flex-1">
                                <input
                                    type="number"
                                    min="0"
                                    className="input input-bordered input-sm w-full"
                                    value={orderDiscount}
                                    onFocus={(e) => e.target.select()}
                                    onChange={(e) => setOrderDiscount(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
                                        e.preventDefault();
                                        document.getElementById("pos-pay-amount-0")?.focus(); // straight to Amount received
                                    }}
                                />
                            </Field>
                            <Field title="Type">
                                <KeySelect ariaLabel="Bill discount type" options={MODES} value={orderMode} onChange={setOrderMode} onNext={() => document.getElementById("pos-pay-method-0")?.focus()} />
                            </Field>
                        </div>
                    )}
                    <div className="flex justify-between text-xl font-bold border-t border-base-300 pt-2">
                        <span>Total</span>
                        <span>{money(total)}</span>
                    </div>

                    <h3 className="pos-title pt-1">Payments</h3>
                    {pays.map((p, i) => (
                        <div key={i} className="space-y-2 border-t border-base-300 pt-2">
                            <div className="flex gap-2 items-end">
                                <Field title="Method">
                                    <KeySelect id={`pos-pay-method-${i}`} ariaLabel="Payment method" options={METHOD_OPTIONS} value={p.method} onChange={(v) => updatePay(i, { method: v })} onNext={() => document.getElementById(`pos-pay-amount-${i}`)?.focus()} />
                                </Field>
                                <Field title="Amount received" className="flex-1 min-w-0">
                                    <input
                                        id={`pos-pay-amount-${i}`}
                                        type="number"
                                        min="0"
                                        inputMode="decimal"
                                        className="input input-bordered input-sm w-full"
                                        placeholder={due > 0 ? String(due) : "Amount"}
                                        value={p.amount}
                                        onFocus={(e) => e.target.select()}
                                        onChange={(e) => updatePay(i, { amount: e.target.value })}
                                        onKeyDown={(e) => {
                                            if (e.key === "F8") {
                                                e.preventDefault();
                                                if (due > 0) updatePay(i, { amount: String(due) }); // F8 = fill the full amount
                                                return;
                                            }
                                            if (e.key !== "Enter" || e.ctrlKey || e.metaKey) return;
                                            e.preventDefault();
                                            tryFinish(); // empty = nothing received (the whole bill stays due), a number = that much received
                                        }}
                                    />
                                </Field>
                                {due > 0 && (
                                    <button type="button" tabIndex={-1} className="btn btn-sm" title="Fill the full amount (F8)" onClick={() => updatePay(i, { amount: String(due) })}>
                                        Full
                                    </button>
                                )}
                                {pays.length > 1 && (
                                    <button type="button" className="btn btn-ghost btn-sm" aria-label="Remove payment" onClick={() => setPays(pays.filter((_, n) => n !== i))}>
                                        ✕
                                    </button>
                                )}
                            </div>
                            {p.method !== "cash" && (
                                <>
                                    <Field title="Transaction reference (required)">
                                        <input className="input input-bordered input-sm w-full" value={p.transactionReference} onChange={(e) => updatePay(i, { transactionReference: e.target.value })} />
                                    </Field>
                                    <div className="text-xs text-black/70">Non-cash payments entered by sales staff are verified by a manager.</div>
                                </>
                            )}
                        </div>
                    ))}
                    <p className="text-xs text-black/70">Amount box: Enter saves the sale. Empty = nothing received, whole bill stays due (registered customer only). F8 = fill the full amount.</p>
                    <button type="button" className="btn btn-sm" onClick={() => setPays([...pays, blankPay()])}>
                        + Split payment
                    </button>
                    <div className="flex justify-between">
                        <span className="pos-label">Paid</span>
                        <span className="font-semibold">{money(paid)}</span>
                    </div>
                    <div className={`flex justify-between font-bold ${due > 0 ? "text-error" : ""}`}>
                        <span>{due >= 0 ? "Due" : "Over-paid"}</span>
                        <span>{money(Math.abs(due))}</span>
                    </div>
                    {hint && (
                        <div className="text-xs text-error" role="alert">
                            {hint}
                        </div>
                    )}
                    {saleError && (
                        <div className="alert alert-error text-sm" role="alert">
                            {saleError} — your cart is unchanged; you can fix it and try again.
                        </div>
                    )}
                    <LoadingButton className="btn btn-primary w-full hidden lg:flex" loading={busy} loadingText="Processing sale…" disabled={blocked} onClick={finish}>
                        Complete sale (Ctrl+Enter)
                    </LoadingButton>
                </Card>
            </div>

            <div className="lg:hidden fixed bottom-0 inset-x-0 bg-white shadow-[0_-2px_8px_rgba(0,0,0,.15)] p-3 flex items-center gap-3 z-20">
                <div className="flex-1 min-w-0">
                    <div className="text-xs text-black/70">
                        {`${cart.reduce((s, i) => s + i.quantity, 0)} items · ${walkIn ? "Walk-in" : who.customer.name}`}
                    </div>
                    <div className="font-bold">
                        {money(total)}
                        {due > 0 && <span className="text-error text-sm">{` (due ${money(due)})`}</span>}
                    </div>
                </div>
                <LoadingButton className="btn btn-primary" loading={busy} loadingText="Processing…" disabled={blocked} onClick={finish}>
                    Complete sale
                </LoadingButton>
            </div>
        </div>
    );
};

export default POS;
