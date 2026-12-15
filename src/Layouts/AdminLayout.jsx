import { Link, NavLink, Outlet } from 'react-router-dom';
import usePermissions from '../Hooks/usePermissions';
import useAuth from '../Hooks/useAuth';
import BrandLogo from '../Components/BrandLogo';
import useSite from '../Hooks/useSite';
import useFeatures from '../Hooks/useFeatures';
import ThemeToggle from '../Components/ThemeToggle';

const MENU = [
  ['/admin', 'Dashboard', ['reports.financial', 'reports.sales']],
  ['/admin/books', 'Books & catalog', ['books.view']],
  ['/admin/inventory', 'Inventory', ['stock.view']],
  ['/admin/purchases', 'Purchases & suppliers', ['purchases.manage']],
  ['/admin/production', 'Book production', ['purchases.manage']],
  ['/admin/orders', 'Online orders', ['orders.manage']],
  ['/admin/quotations', 'Quotations', ['quotations.create', 'quotations.viewAll', 'quotations.approve', 'quotations.convert'], 'quotations'],
  ['/admin/invoices', 'Invoices', ['sales.viewAll', 'sales.viewOwn', 'payments.view']],
  ['/admin/dues', 'Customer dues', ['payments.collect', 'payments.collectOwn', 'payments.view']],
  ['/admin/payments', 'Payments', ['payments.view', 'payments.collect']],
  ['/admin/expenses', 'Expenses', ['expenses.view', 'expenses.manage']],
  ['/admin/accounts', 'Accounts', ['payments.view', 'expenses.view']],
  ['/admin/statement', 'Income & expense', ['profit.view']],
  ['/admin/reports', 'Reports', ['reports.sales', 'reports.ownSales', 'reports.financial', 'reports.inventory', 'profit.view']],
  ['/admin/employees', 'Employees', ['employees.manage']],
  ['/admin/move-data', 'Move old data', ['settings.manage']],
  ['/admin/settings', 'Settings', ['settings.view']],
  ['/admin/catalog', 'Names & categories', ['books.manage']],
  ['/admin/customers', 'Customers', ['customers.edit', 'pos.sell', 'payments.view']],
  ['/admin/banners', 'Banners', ['banners.manage'], 'banners'],
  ['/admin/features', 'Features', ['features.manage']],
  ['/admin/audit', 'Audit logs', ['audit.view', 'audit.viewLimited']],
];

export default function AdminLayout() {
  const { can } = usePermissions();
  const { user, logout } = useAuth();
  const { L } = useSite();
  const { enabled } = useFeatures();
  const items = MENU.filter(([, , perms, feature]) => can(...perms) && (!feature || enabled(feature)));
  return (
    <div className="drawer lg:drawer-open bg-base-200 min-h-screen">
      <input id="admin-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content">
        <div className="navbar bg-base-100 shadow-sm lg:hidden">
          <label htmlFor="admin-drawer" className="btn btn-ghost">☰ Menu</label>
          <div className="ml-auto"><ThemeToggle compact /></div>
        </div>
        <Outlet />
      </div>
      <div className="drawer-side z-30">
        <label htmlFor="admin-drawer" className="drawer-overlay" />
        <ul className="menu bg-base-100 w-64 min-h-full p-3 gap-1">
          <li className="px-2 pb-1"><Link to="/" className="p-0 hover:bg-transparent"><BrandLogo className="h-14 w-auto" /></Link></li>
          <li className="menu-title">{user?.role?.replace('_', ' ')}</li>
          <li className="px-2 py-1"><ThemeToggle className="w-full" /></li>
          {items.map(([to, label]) => <li key={to}><NavLink to={to} end={to === '/admin'}>{to === '/admin/books' ? `${L.items} & catalog` : label}</NavLink></li>)}
          {can('pos.sell') && <li><Link to="/pos" className="text-primary">Open POS →</Link></li>}
          <li><Link to="/">Storefront</Link></li>
          <li><Link to="/employee/profile">My profile</Link></li>
          <li><button onClick={logout}>Logout</button></li>
        </ul>
      </div>
    </div>
  );
}
