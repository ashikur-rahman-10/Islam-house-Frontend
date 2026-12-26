import React from "react";
import { Link } from "react-router-dom";
import { FaShoppingCart } from "react-icons/fa";
import toast from "react-hot-toast";
import { useCart } from "../features/cart/CartProvider";
import { money } from "../utils/format";
import useSite from "../Hooks/useSite";
import usePermissions from "../Hooks/usePermissions";
import { presetIcon } from "../utils/icons";

const BookCard = ({ book }) => {
    const cart = useCart();
    const { isStaff } = usePermissions();
    const { catalog } = useSite();
    const Icon = presetIcon(catalog.preset);
    const out = book.stockStatus === "out_of_stock";
    const off = book.price < book.sellingPrice ? Math.round((1 - book.price / book.sellingPrice) * 100) : 0;
    return (
        <div className="group card bg-base-100 border border-base-300 hover:shadow-lg hover:-translate-y-0.5 transition overflow-hidden">
            <Link to={`/books/${book.slug}`} className="relative block" aria-label={book.title}>
                <figure className="aspect-[3/4] bg-gradient-to-br from-secondary to-base-300 overflow-hidden">
                    {book.coverImages?.[0] ? (
                        <img src={book.coverImages[0]} alt={book.title} className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                    ) : (
                        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-3 text-center text-secondary-content">
                            <Icon className="text-3xl opacity-60" />
                            <span className="text-sm font-medium line-clamp-3">{book.title}</span>
                        </div>
                    )}
                </figure>
                {off > 0 && <span className="badge badge-accent absolute top-2 left-2 font-semibold">-{off}%</span>}
                {out && <span className="absolute inset-0 bg-base-100/70 grid place-items-center font-semibold">Out of stock</span>}
            </Link>
            <div className="card-body p-3 gap-1">
                <Link to={`/books/${book.slug}`} className="font-semibold leading-snug line-clamp-2 min-h-[2.6em] hover:text-primary">
                    {book.title}
                </Link>
                <div className="text-xs opacity-70 line-clamp-1 min-h-[1.2em]">{book.authors?.map((a) => a.name).join(", ")}</div>
                <div className="flex items-baseline gap-2 mt-1">
                    <span className="font-bold text-primary text-lg">{money(book.price)}</span>
                    {off > 0 && <span className="line-through text-xs opacity-50">{money(book.sellingPrice)}</span>}
                </div>
                <button
                    className="btn btn-primary btn-sm mt-1"
                    disabled={out || isStaff}
                    title={isStaff ? "Staff accounts cannot order. Use the POS." : undefined}
                    onClick={() => {
                        cart.add(book);
                        toast.success("Added to cart");
                    }}
                >
                    <FaShoppingCart /> {out ? "Unavailable" : "Add to cart"}
                </button>
            </div>
        </div>
    );
};

export default BookCard;
