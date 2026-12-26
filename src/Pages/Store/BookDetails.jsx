import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaMoneyBillWave, FaShieldAlt, FaShoppingCart, FaTruck } from "react-icons/fa";
import toast from "react-hot-toast";
import { fetchBook } from "../../api/booksApi";
import { addRecent } from "../../utils/consent";
import { useCart } from "../../features/cart/CartProvider";
import usePermissions from "../../Hooks/usePermissions";
import { Badge, ErrorBox, useDocTitle } from "../../Components/Ui";
import { SkeletonTable } from "../../Components/Skeleton";
import { date, money } from "../../utils/format";
import useSite from "../../Hooks/useSite";
import { presetIcon } from "../../utils/icons";

const BookDetails = () => {
    const { slug } = useParams();
    const cart = useCart();
    const { isStaff } = usePermissions();
    const navigate = useNavigate();
    const [qty, setQty] = useState(1);
    const { L, catalog } = useSite();
    const Icon = presetIcon(catalog.preset);
    const { data: b, isLoading, error, refetch } = useQuery({ queryKey: ["book", slug], queryFn: () => fetchBook(slug), refetchOnMount: "always", refetchOnWindowFocus: true, refetchInterval: 30000 });
    useDocTitle(b?.title || L.item);
    useEffect(() => { if (b?.slug) addRecent(b.slug); }, [b?.slug]); // remembered only if the visitor accepted cookies
    if (isLoading) return <SkeletonTable rows={8} />;
    if (error) return <ErrorBox error={error} retry={refetch} />;

    const out = b.stockStatus === "out_of_stock";
    const off = b.price < b.sellingPrice ? Math.round((1 - b.price / b.sellingPrice) * 100) : 0;
    const row = (k, v) => (v ? <tr><th className="w-36 font-medium opacity-70">{k}</th><td>{v}</td></tr> : null);
    const authorLinks = b.authors?.map((a, i) => (
        <span key={a._id}>{i > 0 && ", "}<Link className="link link-primary" to={`/books?author=${a._id}`}>{a.name}</Link></span>
    ));
    const add = (go) => {
        cart.add(b, qty);
        if (go) navigate("/checkout");
        else toast.success("Added to cart");
    };

    return (
        <div className="space-y-4">
            <nav className="text-sm breadcrumbs" aria-label="Breadcrumb">
                <ul>
                    <li><Link to="/">Home</Link></li>
                    <li><Link to="/books">{L.items}</Link></li>
                    <li className="opacity-70 truncate max-w-[50vw]">{b.title}</li>
                </ul>
            </nav>

            <div className="grid md:grid-cols-[320px_1fr] lg:grid-cols-[380px_1fr] gap-6 bg-base-100 border border-base-300 p-4 sm:p-6 rounded-box">
                <div className="md:sticky md:top-[calc(var(--header-h,120px)+1rem)] h-fit">
                    <div className="relative bg-gradient-to-br from-secondary to-base-300 rounded-box aspect-[3/4] overflow-hidden">
                        {b.coverImages?.[0] ? (
                            <img src={b.coverImages[0]} alt={b.title} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full grid place-items-center text-center p-6"><Icon className="text-5xl opacity-40" /></div>
                        )}
                        {off > 0 && <span className="badge badge-accent absolute top-3 left-3 font-semibold">-{off}%</span>}
                    </div>
                </div>

                <div className="space-y-4 min-w-0">
                    <div>
                        <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{b.title}</h1>
                        {b.titleAlt && <p className="text-lg opacity-70">{b.titleAlt}</p>}
                        {catalog.showCreator && b.authors?.length > 0 && <p className="mt-1">{catalog.preset === "books" ? "by" : `${L.creator}:`} {authorLinks}</p>}
                    </div>

                    <div className="flex flex-wrap items-baseline gap-3">
                        <span className="text-3xl font-bold text-primary">{money(b.price)}</span>
                        {off > 0 && <span className="line-through opacity-50">{money(b.sellingPrice)}</span>}
                        <Badge status={b.stockStatus} />
                    </div>

                    {!out && (
                        <div className="flex flex-wrap gap-2 items-center">
                            <input type="number" min="1" max={b.maxOrderQty} value={qty} aria-label="Quantity" onChange={(e) => setQty(Math.max(1, Math.min(b.maxOrderQty, Number(e.target.value) || 1)))} className="input input-bordered w-24" />
                            <button className="btn btn-primary" disabled={isStaff} onClick={() => add(false)}><FaShoppingCart /> Add to cart</button>
                            <button className="btn btn-accent" disabled={isStaff} onClick={() => add(true)}>Buy now</button>
                            {isStaff && <p className="w-full text-sm opacity-70">Staff accounts cannot order. Use the POS.</p>}
                        </div>
                    )}

                    <ul className="grid sm:grid-cols-3 gap-2 text-sm">
                        <li className="flex items-center gap-2 bg-base-200 rounded-box p-2"><FaMoneyBillWave className="text-primary" /> Cash on delivery</li>
                        <li className="flex items-center gap-2 bg-base-200 rounded-box p-2"><FaTruck className="text-primary" /> Delivery all over Bangladesh</li>
                        <li className="flex items-center gap-2 bg-base-200 rounded-box p-2"><FaShieldAlt className="text-primary" /> Genuine {L.itemLower}</li>
                    </ul>

                    <div className="overflow-x-auto">
                        <table className="table table-sm">
                            <tbody>
                                {catalog.showTranslator && row(L.translator, b.translators?.map((a) => a.name).join(", "))}
                                {b.includes?.length > 0 && row("This package includes", (
                                    <ul className="list-disc ml-4">
                                        {b.includes.map((i) => (
                                            <li key={i.title}>{i.quantity} × {i.slug ? <Link className="link link-primary" to={`/books/${i.slug}`}>{i.title}</Link> : i.title}</li>
                                        ))}
                                    </ul>
                                ))}
                                {catalog.showEditor && row(L.editor, b.editors?.map((a) => a.name).join(", "))}
                                {catalog.showPublisher && row(L.publisher, b.publisher?.name)}
                                {row(L.category, b.categories?.map((c) => c.name).join(", "))}
                                {catalog.showLanguage && row("Language", b.language)}
                                {catalog.showEdition && row("Edition", b.edition)}
                                {catalog.showPages && row("Pages", b.pages)}
                                {catalog.showBinding && row("Binding", b.binding)}
                                {catalog.customFields.map((f) => b.attributes?.[f.key] !== undefined && row(f.label, f.type === "yesno" ? (b.attributes[f.key] ? "Yes" : "No") : f.type === "date" ? date(b.attributes[f.key]) : String(b.attributes[f.key])))}
                                {catalog.showCode && row(L.code, b.isbn)}
                                {row("SKU", b.sku)}
                            </tbody>
                        </table>
                    </div>

                    {b.description && (
                        <div>
                            <h2 className="font-bold text-primary mb-1">About this {L.itemLower}</h2>
                            <p className="whitespace-pre-line leading-relaxed opacity-90">{b.description}</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BookDetails;
