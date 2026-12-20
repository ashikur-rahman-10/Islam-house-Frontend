import React from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
    FaBook, FaBoxes, FaBullhorn, FaCashRegister, FaChartLine, FaClipboardList, FaCog, FaCreditCard, FaDatabase, FaFileInvoiceDollar,
    FaHandHoldingUsd, FaHandshake, FaHistory, FaHome, FaListAlt, FaMoneyBillWave, FaReceipt, FaShoppingBasket, FaSignOutAlt, FaStore, FaToggleOn,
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
    ["/admin/invoices", "Selling Invoice", ["sales.viewAll", "sales.viewOwn", "payments.view"], null, FaFileInvoiceDollar, "text-blue-600"],
    ["/admin/dues", "Customer dues", ["payments.collect", "payments.collectOwn", "payments.view"], null, FaHandHoldingUsd, "text-red-500"],
    ["/admin/returns", "Returns", ["payments.collect"], null, FaUndoAlt, "text-orange-500"],
    ["/admin/payments", "Customer payments", ["payments.view", "payments.collect"], null, FaCreditCard, "text-green-600"],
    ["/admin/expenses", "Expenses", ["expenses.view", "expenses.manage"], null, FaReceipt, "text-amber-600"],
    ["/admin/accounts", "Accounts", ["payments.view", "expenses.view"], null, FaWallet, "text-indigo-600"],
    ["/admin/statement", "Income & expense", ["profit.view"], null, FaMoneyBillWave, "text-lime-600"],
    ["/admin/quotations", "Quotations", ["quotations.create", "quotations.viewAll", "quotations.approve", "quotations.convert"], "quotations", FaClipboardList, "text-teal-600"],
    ["/admin/orders", "Online orders", ["orders.manage"], null, FaShoppingBasket, "text-pink-500"],
    ["/admin/customers", "Customers", ["customers.edit", "pos.sell", "payments.view"], null, FaUsers, "text-sky-500"],
    ["/admin/books", "Books & catalog", ["books.view"], null, FaBook, "text-sky-600"],
    ["/admin/stock", "Stock", ["stock.view"], null, FaBoxes, "text-orange-500"],
    ["/admin/purchases", "Purchases (stock in)", ["purchases.manage"], "purchases", FaTruckLoading, "text-violet-600"],
    // a dropdown: [key, label, [], null, icon, colour, children]; each child is [path, label, permissions]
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
    ["/admin/catalog", "Names & categories", ["books.manage"], null, FaListAlt, "text-rose-500"],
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
    const items = MENU.filter(([, , perms, feature]) => can(...perms) && (!feature || enabled(feature)));
    return (
        <div className="admin-area drawer lg:drawer-open bg-base-200 min-h-screen">
            <input id="admin-drawer" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content">
                <div className="navbar bg-primary text-primary-content shadow-md lg:hidden">
                    <label htmlFor="admin-drawer" className="btn btn-ghost text-lg">☰ Menu</label>
                    <div className="ml-auto flex items-center gap-2"><LangToggle compact /><ThemeToggle compact iconOnly /></div>
                </div>
                <Outlet />
            </div>
            <div className="drawer-side z-30">
                <label htmlFor="admin-drawer" className="drawer-overlay" />
                <ul className="admin-menu menu bg-base-100 w-72 min-h-full p-3 gap-1 border-r border-base-300">
                    <li className="px-2 pb-1"><Link to="/" className="p-0 hover:bg-transparent"><BrandLogo className="h-14 w-auto" /></Link></li>
                    <li className="menu-title">
                        <span className="badge badge-primary badge-lg capitalize font-bold">{user?.role?.replace("_", " ")}</span>
                    </li>
                    <li className="px-2 py-1 hover:bg-transparent">
                        <div className="flex flex-row items-center justify-between gap-2 p-0 hover:bg-transparent">
                            <LangToggle compact />
                            <ThemeToggle iconOnly />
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
                                        <li key={p}><NavLink to={p} end>{l}</NavLink></li>
                                    ))}
                                </ul>
                            </details>
                        </li>
                    ) : (
                        <li key={to}>
                            <NavLink to={to} end={to === "/admin" || to === "/pos"} className="gap-3">
                                <Icon className={`text-xl shrink-0 ${color}`} />
                                <span>{to === "/admin/books" ? `${L.items} & catalog` : label}</span>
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
