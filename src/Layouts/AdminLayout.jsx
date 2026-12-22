import React, { useEffect, useRef } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { tr } from "../Providers/LangProvider";
import useAxiosSecure from "../Hooks/useAxiosSecure";
import {
    FaBook, FaBoxes, FaBullhorn, FaCashRegister, FaChartLine, FaClipboardList, FaCog, FaCreditCard, FaDatabase, FaFileInvoiceDollar,
    FaBell, FaHandHoldingUsd, FaHandshake, FaHistory, FaHome, FaListAlt, FaMoneyBillWave, FaReceipt, FaShoppingBasket, FaSignOutAlt, FaStore, FaToggleOn,
    FaTruckLoading, FaUndoAlt, FaUser, FaUsers, FaUserTie, FaWallet,
} from "react-icons/fa";
import usePermissions from "../Hooks/usePermissions";
import useAuth from "../Hooks/useAuth";
import BrandLogo from "../Components/BrandLogo";
import useSite from "../Hooks/useSite";
import useFeatures from "../Hooks/useFeatures";
import ThemeToggle from "../Components/ThemeToggle";
import LangToggle from "../Components/LangToggle";

// [path, label, permissions, feature flag, icon, icon colour]
const MENU = [
    ["/admin", "Dashboard", ["reports.financial", "reports.sales"], null, FaHome, "text-emerald-600"],
    ["/pos", "POS", ["pos.sell"], null, FaCashRegister, "text-green-600"],
    ["/admin/orders", "Online orders", ["orders.manage"], null, FaShoppingBasket, "text-pink-500"], // right after POS; shows a count badge when new orders arrive
    // a dropdown: [key, label, any-of-the-children's permissions, feature, icon, colour, children]; each child is [path, label, permissions]
    [
        "group:sales", "Sales & Customers", ["sales.viewAll", "sales.viewOwn", "payments.view", "payments.collect", "payments.collectOwn", "customers.edit", "pos.sell"], null, FaFileInvoiceDollar, "text-blue-600",
        [
            ["/admin/invoices", "Selling Invoice", ["sales.viewAll", "sales.viewOwn", "payments.view"]],
            ["/admin/dues", "Customer dues", ["payments.collect", "payments.collectOwn", "payments.view"]],
            ["/admin/returns", "Returns", ["payments.collect"]],
            ["/admin/payments", "Customer payments", ["payments.view", "payments.collect"]],
            ["/admin/customers", "Customers", ["customers.edit", "pos.sell", "payments.view"]],
        ],
    ],
    [
        "group:books", "Books & Stock", ["books.view", "stock.view", "books.manage"], null, FaBook, "text-sky-600",
        [
            ["/admin/books", "Books & catalog", ["books.view"]],
            ["/admin/stock", "Stock", ["stock.view"]],
            ["/admin/catalog", "Names & categories", ["books.manage"]],
        ],
    ],
    ["/admin/expenses", "Expenses", ["expenses.view", "expenses.manage"], null, FaReceipt, "text-amber-600"],
    ["/admin/accounts", "Accounts", ["payments.view", "expenses.view"], null, FaWallet, "text-indigo-600"],
    ["/admin/statement", "Income & expense", ["profit.view"], null, FaMoneyBillWave, "text-lime-600"],
    ["/admin/quotations", "Quotations", ["quotations.create", "quotations.viewAll", "quotations.approve", "quotations.convert"], "quotations", FaClipboardList, "text-teal-600"],
    ["/admin/purchases", "Purchases (stock in)", ["purchases.manage"], "purchases", FaTruckLoading, "text-violet-600"],
    [
        "group:suppliers", "Payment & Suppliers", ["suppliers.view", "supplierPayments.view", "supplierPayments.add"], null, FaHandshake, "text-violet-700",
        [
            ["/admin/supplier-payments/new", "Add Payments", ["supplierPayments.add"]],
            ["/admin/supplier-payments", "Payment History", ["supplierPayments.view"]],
            ["/admin/suppliers", "Suppliers", ["suppliers.view"]],
        ],
    ],
    ["/admin/reports", "Reports", ["reports.sales", "reports.ownSales", "reports.financial", "reports.inventory", "profit.view"], null, FaChartLine, "text-cyan-600"],
    ["/admin/employees", "Employees", ["employees.manage"], null, FaUserTie, "text-fuchsia-600"],
    ["/admin/move-data", "Move old data", ["settings.manage"], null, FaDatabase, "text-slate-500"],
    ["/admin/settings", "Settings", ["settings.view"], null, FaCog, "text-gray-500"],
    ["/admin/banners", "Banners", ["banners.manage"], "banners", FaBullhorn, "text-orange-600"],
    ["/admin/features", "Features", ["features.manage"], null, FaToggleOn, "text-purple-600"],
    ["/admin/audit", "Audit logs", ["audit.view", "audit.viewLimited"], null, FaHistory, "text-stone-500"],
];

const AdminLayout = () => {
    const { can } = usePermissions();
    const { user, logout } = useAuth();
    const { L } = useSite();
    const { enabled } = useFeatures();
    const { pathname } = useLocation();
    const api = useAxiosSecure();
    // new online orders = orders still in "placed" (not confirmed yet). Checked every 15 seconds, also while the tab is in the background.
    // They stay in the menu badge and the banner until someone confirms (or cancels) them.
    const pendingQ = useQuery({
        queryKey: ["orders-new"], queryFn: () => api.get("/orders", { params: { status: "placed", limit: 5 } }).then((r) => r.data),
        enabled: can("orders.manage"), refetchInterval: 15000, refetchIntervalInBackground: true, refetchOnWindowFocus: true,
    });
    const newOrders = pendingQ.data?.total || 0;
    const pendingList = pendingQ.data?.items || [];
    const seen = useRef(null);
    useEffect(() => {
        if (seen.current !== null && newOrders > seen.current) toast(tr(`${newOrders - seen.current} new online order(s) arrived`), { icon: "🔔" });
        seen.current = newOrders;
    }, [newOrders]);
    const items = MENU.filter(([, , perms, feature]) => can(...perms) && (!feature || enabled(feature)));
    return (
        <div className="admin-area drawer lg:drawer-open bg-base-200 min-h-screen">
            <input id="admin-drawer" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content">
                <div className="navbar bg-primary text-primary-content shadow-md lg:hidden sticky top-0 z-20">
                    <label htmlFor="admin-drawer" className="btn btn-ghost text-lg">☰ Menu</label>
                    <div className="ml-auto flex items-center gap-1">
                        {can("orders.manage") && (
                            <Link to="/admin/orders?status=placed" className="btn btn-ghost btn-sm btn-square" aria-label="Online orders">
                                <span className="indicator"><FaBell className="text-lg" />{newOrders > 0 && <span className="indicator-item badge badge-error badge-xs text-white">{newOrders > 99 ? "99+" : newOrders}</span>}</span>
                            </Link>
                        )}
                        <LangToggle />
                        <ThemeToggle />
                    </div>
                </div>
                {newOrders > 0 && (
                        <div role="status" className="flex items-center gap-2 px-3 py-1.5 text-sm bg-amber-50 text-amber-900 border-b border-amber-200">
                            <span className="relative flex h-2 w-2 shrink-0"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" /><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" /></span>
                            <span className="font-medium">{`${newOrders} new online order(s) to confirm`}</span>
                            <span className="hidden sm:inline text-xs opacity-70 truncate">{pendingList.slice(0, 3).map((o) => o.orderNumber).join(" · ")}{newOrders > 3 ? " …" : ""}</span>
                            <Link to="/admin/orders?status=placed" className="ml-auto font-semibold whitespace-nowrap hover:underline">View →</Link>
                        </div>
                    )}
                    <Outlet />
            </div>
            <div className="drawer-side z-30">
                <label htmlFor="admin-drawer" className="drawer-overlay" />
                <ul className="admin-menu menu bg-base-100 w-72 min-h-full p-3 gap-1 border-r border-base-300">
                    <li className="pb-0 hover:bg-transparent"><Link to="/" className="p-0 justify-center hover:bg-transparent"><BrandLogo className="h-14 w-auto mx-auto" /></Link></li>
                    <li className="hover:bg-transparent">
                        <div className="flex flex-row items-center justify-center gap-1 p-0 hover:bg-transparent">
                            <span className="text-[11px] font-semibold uppercase tracking-wider opacity-60 capitalize">{user?.role?.replace("_", " ")}</span>
                            <span className="opacity-30">·</span>
                            <LangToggle />
                            <ThemeToggle />
                        </div>
                    </li>
                    {items.map(([to, label, , , Icon, color, children]) => children ? (
                        <li key={to}>
                            <details open={children.some(([p]) => pathname.startsWith(p))}>
                                <summary className="gap-3">
                                    <Icon className={`text-xl shrink-0 ${color}`} />
                                    <span>{label}</span>
                                </summary>
                                <ul>
                                    {children.filter(([, , perms]) => can(...perms)).map(([p, l]) => (
                                        <li key={p}><NavLink to={p} end>{p === "/admin/books" ? `${L.items} & catalog` : l}</NavLink></li>
                                    ))}
                                </ul>
                            </details>
                        </li>
                    ) : (
                        <li key={to}>
                            <NavLink to={to} end={to === "/admin" || to === "/pos"} className={`gap-3 ${to === "/admin/orders" && newOrders > 0 ? "bg-error/10 font-semibold" : ""}`}>
                                <Icon className={`text-xl shrink-0 ${color}`} />
                                <span className="flex-1">{label}</span>
                                {to === "/admin/orders" && newOrders > 0 && <span className="badge badge-error badge-sm text-white animate-pulse" aria-label={`${newOrders} new orders`}>{newOrders > 99 ? "99+" : newOrders}</span>}
                            </NavLink>
                        </li>
                    ))}
                    <li className="menu-title mt-2">Quick links</li>
                    <li><Link to="/" className="gap-3"><FaStore className="text-xl text-emerald-600" />Storefront</Link></li>
                    <li><Link to="/employee/profile" className="gap-3"><FaUser className="text-xl text-sky-600" />My profile</Link></li>
                    <li><button onClick={logout} className="gap-3 text-error"><FaSignOutAlt className="text-xl" />Logout</button></li>
                </ul>
            </div>
        </div>
    );
};

export default AdminLayout;
