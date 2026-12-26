import React, { useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaBars, FaChevronDown, FaPhoneAlt, FaShoppingCart, FaSignInAlt, FaTimes, FaUser } from "react-icons/fa";
import useAuth from "../Hooks/useAuth";
import usePermissions from "../Hooks/usePermissions";
import { useCart } from "../features/cart/CartProvider";
import { fetchCatalog, fetchPublicSettings } from "../api/booksApi";
import SearchBox from "./SearchBox";
import BrandLogo from "./BrandLogo";
import ThemeToggle from "./ThemeToggle";
import useSite from "../Hooks/useSite";

const linkCls = ({ isActive }) =>
    `whitespace-nowrap px-3 py-2 text-sm font-medium border-b-2 transition-colors ${isActive ? "border-primary text-primary" : "border-transparent hover:text-primary"}`;

// Fixed to the top, spans the whole screen width, content is centred. The spacer below it is as tall as the header
// (measured, because the header height changes between phone and desktop).
const Navbar = () => {
    const { user, fbUser, logout } = useAuth();
    const { isStaff } = usePermissions();
    const { count } = useCart();
    const { name: shopName, site, L } = useSite();
    const location = useLocation();
    const [menu, setMenu] = useState(false);
    const headerRef = useRef(null);
    const settings = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings, staleTime: 300000 });
    const cats = useQuery({ queryKey: ["catalog", "categories"], queryFn: () => fetchCatalog("categories"), staleTime: 300000 });
    const sp = new URLSearchParams(location.search);
    const q = sp.get("q") || "";
    const onList = location.pathname === "/books";
    const onLogin = ["/login", "/employee-login"].includes(location.pathname); // sign-in pages stay clean: no shop shortcuts
    const quick = [
        { label: `All ${L.items}`, to: "/books", on: onList && !["featured", "package", "new", "offers", "category", "q"].some((k) => sp.get(k)) },
        { label: "Featured", to: "/books?featured=true", on: onList && sp.get("featured") === "true" },
        { label: `Package ${L.items}`, to: "/books?package=true", on: onList && sp.get("package") === "true" },
        { label: "New arrivals", to: "/books?new=true&sort=newest", on: onList && sp.get("new") === "true" },
        { label: "Offers", to: "/books?offers=true", on: onList && sp.get("offers") === "true", tone: "text-error" },
    ];

    useLayoutEffect(() => {
        const el = headerRef.current;
        if (!el) return undefined;
        const set = () => document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
        set();
        const ro = new ResizeObserver(set);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const phone = settings.data?.company?.phone;
    const signedIn = !!user; // customer (Firebase) or employee (username)

    return (
        <>
            <header ref={headerRef} className="fixed top-0 inset-x-0 z-50 w-full bg-base-100 shadow-sm">
                <div className="hidden md:block bg-primary text-primary-content text-xs">
                    <div className="max-w-7xl mx-auto px-4 h-8 flex items-center justify-between">
                        <span className="flex items-center gap-2">
                            <FaPhoneAlt /> {phone ? `Hotline: ${phone}` : site.tagline} · Cash on delivery all over Bangladesh
                        </span>
                        <span className="flex items-center gap-4">
                            <Link to="/info/faq" className="hover:underline">FAQ</Link>
                            <Link to="/info/returns" className="hover:underline">Return policy</Link>
                            <Link to="/info/contact" className="hover:underline">Contact</Link>
                        </span>
                    </div>
                </div>

                <div className="border-b border-base-300">
                    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-2 flex items-center gap-2 sm:gap-4">
                        <button className="btn btn-ghost btn-square md:hidden" aria-label={menu ? "Close menu" : "Open menu"} aria-expanded={menu} onClick={() => setMenu(!menu)}>
                            {menu ? <FaTimes /> : <FaBars />}
                        </button>
                        <Link to="/" className="flex items-center min-w-0 shrink" aria-label={`${shopName} home`}>
                            <BrandLogo className="h-10 sm:h-12 w-auto max-w-full" />
                        </Link>
                        <SearchBox key={q} initial={q} className="hidden md:block flex-1 max-w-2xl mx-auto" />
                        <div className="ml-auto flex items-center gap-1 shrink-0 relative z-10">
                            <ThemeToggle />
                            {signedIn ? (
                                <div className="dropdown dropdown-end">
                                    <button className="btn btn-ghost btn-circle btn-sm" tabIndex={0} aria-label={user.name || "Account"}>
                                        {fbUser?.photoURL ? (
                                            <img src={fbUser.photoURL} alt="" referrerPolicy="no-referrer" className="w-8 h-8 rounded-full object-cover" />
                                        ) : (
                                            <span className="w-8 h-8 rounded-full bg-primary text-primary-content grid place-items-center text-sm font-bold">{(user.name || "?").trim().charAt(0).toUpperCase()}</span>
                                        )}
                                    </button>
                                    <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box shadow-lg border border-base-300 z-50 w-52 p-2 mt-1">
                                        <li className="menu-title truncate">{user.name}</li>
                                        {!isStaff && <li><Link to="/account">My account</Link></li>}
                                        {!isStaff && <li><Link to="/account/orders">My orders</Link></li>}
                                        {isStaff && <li><Link to="/admin">Admin panel</Link></li>}
                                        {isStaff && <li><Link to="/employee/profile">My profile</Link></li>}
                                        {isStaff && <li><Link to="/pos">POS</Link></li>}
                                        <li><button onClick={logout}>Logout</button></li>
                                    </ul>
                                </div>
                            ) : (
                                <Link to="/login" className="btn btn-outline btn-primary btn-sm rounded-full px-4 gap-1.5 shrink-0 font-medium" aria-label="Login"><FaSignInAlt className="text-xs" /> Login</Link>
                            )}
                            {signedIn && !isStaff && (
                            <Link to="/cart" className="btn btn-ghost btn-sm relative" aria-label={`Cart, ${count} items`}>
                                <FaShoppingCart className="text-lg" />
                                <span className="badge badge-accent badge-sm absolute -top-1 -right-1">{count}</span>
                            </Link>
                            )}
                        </div>
                    </div>
                    <div className="md:hidden px-3 pb-2">
                        <SearchBox key={`m-${q}`} initial={q} />
                    </div>
                </div>

                {!onLogin && (
                    <nav className="bg-base-100" aria-label={`${L.item} shortcuts`}>
                        <div className="max-w-7xl mx-auto px-2 sm:px-4 flex items-center">
                            <div className="dropdown">
                                <button type="button" tabIndex={0} className="btn btn-ghost btn-sm gap-1 shrink-0">Categories <FaChevronDown className="text-xs" /></button>
                                <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box shadow-lg border border-base-300 z-50 w-64 max-h-80 overflow-y-auto flex-nowrap p-2 mt-1">
                                    {cats.data?.length ? cats.data.map((c) => <li key={c._id}><Link to={`/books?category=${c._id}`} onClick={() => document.activeElement?.blur()}>{c.name}</Link></li>) : <li className="px-3 py-2 text-sm opacity-60">No categories yet</li>}
                                </ul>
                            </div>
                            <div className="flex overflow-x-auto no-scrollbar flex-1">
                                {quick.map((l) => (
                                    <Link key={l.label} to={l.to} className={`whitespace-nowrap px-3 py-2 text-sm font-medium border-b-2 transition-colors ${l.on ? "border-primary text-primary" : "border-transparent hover:text-primary"} ${l.tone || ""}`}>{l.label}</Link>
                                ))}
                            </div>
                        </div>
                    </nav>
                )}

                {menu && (
                    <div className="md:hidden border-t border-base-300 bg-base-100">
                        <ul className="menu p-2" onClick={() => setMenu(false)}>
                            {quick.map((l) => <li key={l.label}><Link to={l.to}>{l.label}</Link></li>)}
                            {cats.data?.length > 0 && <li><details><summary>Categories</summary><ul>{cats.data.map((c) => <li key={c._id}><Link to={`/books?category=${c._id}`}>{c.name}</Link></li>)}</ul></details></li>}
                            <li><Link to="/account/orders">My orders</Link></li>
                            <li><Link to="/info/faq">FAQ</Link></li>
                            <li><Link to="/info/returns">Return policy</Link></li>
                            <li><Link to="/info/contact">Contact</Link></li>
                            {!signedIn && <li><Link to="/login" className="font-bold text-primary"><FaSignInAlt /> Login</Link></li>}
                            {signedIn && isStaff && <li><Link to="/employee/profile">My profile</Link></li>}
                            {signedIn && isStaff && <li><Link to="/admin">Admin panel</Link></li>}
                            {signedIn && isStaff && <li><Link to="/pos">POS</Link></li>}
                            {signedIn && <li><button onClick={logout}>Logout</button></li>}
                        </ul>
                    </div>
                )}
            </header>
            <div aria-hidden="true" style={{ height: "var(--header-h, 120px)" }} />
        </>
    );
};

export default Navbar;
