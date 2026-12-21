import { lazy, Suspense } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import StoreLayout from './Layouts/StoreLayout';
import AdminLayout from './Layouts/AdminLayout';
import POSLayout from './Layouts/POSLayout';
import PrivateRoute from './Routes/PrivateRoute';
import { EmployeeProtectedRoute } from './Routes/Guards';
import PermissionRoute from './Routes/PermissionRoute';
import { Spinner } from './Components/Ui';
import LoadingScreen from './Components/LoadingScreen';
import useAuth from './Hooks/useAuth';

const L = (f) => lazy(f);
const Home = L(() => import('./Pages/Store/Home'));
const Books = L(() => import('./Pages/Store/Books'));
const BookDetails = L(() => import('./Pages/Store/BookDetails'));
const Cart = L(() => import('./Pages/Store/Cart'));
const Checkout = L(() => import('./Pages/Store/Checkout'));
const Login = L(() => import('./Pages/Store/Login'));
const Info = L(() => import('./Pages/Store/Info'));
const VerifyInvoice = L(() => import('./Pages/Store/VerifyInvoice'));
const Account = L(() => import('./Pages/Customer/Account'));
const MyOrders = L(() => import('./Pages/Customer/MyOrders'));
const MyOrder = L(() => import('./Pages/Customer/MyOrder'));
const Dashboard = L(() => import('./Pages/Admin/Dashboard'));
const AdminBooks = L(() => import('./Pages/Admin/Books'));
const Stock = L(() => import('./Pages/Stock/Stock'));
const Returns = L(() => import('./Pages/Returns/Returns'));
const PaymentDetail = L(() => import('./Pages/Accounting/PaymentDetail'));
const Purchases = L(() => import('./Pages/Purchases/Purchases'));
const Suppliers = L(() => import('./Pages/Suppliers/Suppliers'));
const SupplierDetail = L(() => import('./Pages/Suppliers/SupplierDetail'));
const AddSupplierPayment = L(() => import('./Pages/Suppliers/AddSupplierPayment'));
const SupplierStatement = L(() => import('./Pages/Suppliers/SupplierStatement'));
const OrderView = L(() => import('./Pages/Admin/OrderView'));
const SupplierPayments = L(() => import('./Pages/Suppliers/SupplierPayments'));
const SupplierPaymentView = L(() => import('./Pages/Suppliers/SupplierPaymentView'));
const AdminOrders = L(() => import('./Pages/Admin/Orders'));
const Invoices = L(() => import('./Pages/Admin/Invoices'));
const InvoiceView = L(() => import('./Pages/Admin/InvoiceView'));
const Dues = L(() => import('./Pages/Accounting/Dues'));
const Payments = L(() => import('./Pages/Accounting/Payments'));
const Expenses = L(() => import('./Pages/Accounting/Expenses'));
const Accounts = L(() => import('./Pages/Accounting/Accounts'));
const Reports = L(() => import('./Pages/Reports/Reports'));
const Employees = L(() => import('./Pages/Admin/Employees'));
const Features = L(() => import('./Pages/Admin/Features'));
const Banners = L(() => import('./Pages/Admin/Banners'));
const Customers = L(() => import('./Pages/Admin/Customers'));
const EmployeeLogin = L(() => import('./Pages/Employee/EmployeeLogin'));
const EmployeeProfile = L(() => import('./Pages/Employee/EmployeeProfile'));
const Catalog = L(() => import('./Pages/Admin/Catalog'));
const Quotations = L(() => import('./Pages/Quotations/Quotations'));
const QuotationForm = L(() => import('./Pages/Quotations/QuotationForm'));
const QuotationView = L(() => import('./Pages/Quotations/QuotationView'));
const Settings = L(() => import('./Pages/Settings/Settings'));
const Audit = L(() => import('./Pages/Settings/Audit'));
const POS = L(() => import('./Pages/POS/POS'));
const Statement = L(() => import('./Pages/Accounting/Statement'));
const MoveOldData = L(() => import('./Pages/Admin/MoveOldData'));

const P = ({ any, children }) => <PermissionRoute any={any}>{children}</PermissionRoute>;

export default function App() {
  const { loading } = useAuth();
  if (loading) return <LoadingScreen message="Starting up…" />;
  return (
    <Suspense fallback={<Spinner />}>
      <Routes>
        <Route element={<StoreLayout />}>
          <Route index element={<Home />} />
          <Route path="books" element={<Books />} />
          <Route path="books/:slug" element={<BookDetails />} />
          <Route path="cart" element={<Cart />} />
          <Route path="checkout" element={<PrivateRoute><Checkout /></PrivateRoute>} />
          <Route path="login" element={<Login />} />
          <Route path="employee-login" element={<EmployeeLogin />} />
          <Route path="employee/profile" element={<EmployeeProtectedRoute><EmployeeProfile /></EmployeeProtectedRoute>} />
          <Route path="info/:page" element={<Info />} />
          <Route path="verify/:token" element={<VerifyInvoice />} />
          <Route path="account" element={<PrivateRoute><Account /></PrivateRoute>} />
          <Route path="account/orders" element={<PrivateRoute><MyOrders /></PrivateRoute>} />
          <Route path="account/orders/:id" element={<PrivateRoute><MyOrder /></PrivateRoute>} />
        </Route>

        <Route path="admin" element={<P><AdminLayout /></P>}>
          <Route index element={<P any={['reports.financial', 'reports.sales', 'reports.ownSales', 'payments.view', 'expenses.view', 'stock.view', 'reports.inventory', 'profit.view']}><Dashboard /></P>} />
          <Route path="books" element={<P any={['books.view']}><AdminBooks /></P>} />
          <Route path="stock" element={<P any={['stock.view']}><Stock /></P>} />
          <Route path="inventory" element={<Navigate to="/admin/stock" replace />} />
          <Route path="payments/:number" element={<P any={['payments.view', 'payments.collect']}><PaymentDetail /></P>} />
          <Route path="returns" element={<P any={['payments.collect']}><Returns /></P>} />
          <Route path="purchases" element={<P any={['purchases.manage']}><Purchases /></P>} />
          <Route path="suppliers" element={<P any={['suppliers.view']}><Suppliers /></P>} />
          <Route path="suppliers/:id/statement" element={<P any={['suppliers.view']}><SupplierStatement /></P>} />
          <Route path="suppliers/:id" element={<P any={['suppliers.view']}><SupplierDetail /></P>} />
          <Route path="supplier-payments" element={<P any={['supplierPayments.view']}><SupplierPayments /></P>} />
          <Route path="supplier-payments/new" element={<P any={['supplierPayments.add']}><AddSupplierPayment /></P>} />
          <Route path="supplier-payments/:id" element={<P any={['supplierPayments.view', 'supplierPayments.add']}><SupplierPaymentView /></P>} />
          <Route path="statement" element={<P any={['profit.view']}><Statement /></P>} />
          <Route path="move-data" element={<P any={['settings.manage']}><MoveOldData /></P>} />
          <Route path="orders" element={<P any={['orders.manage']}><AdminOrders /></P>} />
          <Route path="orders/:id" element={<P any={['orders.manage']}><OrderView /></P>} />
          <Route path="invoices" element={<P any={['sales.viewAll', 'sales.viewOwn', 'payments.view']}><Invoices /></P>} />
          <Route path="invoices/:number" element={<P any={['sales.viewAll', 'sales.viewOwn', 'payments.view']}><InvoiceView /></P>} />
          <Route path="dues" element={<P any={['payments.collect', 'payments.collectOwn', 'payments.view']}><Dues /></P>} />
          <Route path="payments" element={<P any={['payments.view', 'payments.collect']}><Payments /></P>} />
          <Route path="expenses" element={<P any={['expenses.view', 'expenses.manage']}><Expenses /></P>} />
          <Route path="accounts" element={<P any={['payments.view', 'expenses.view']}><Accounts /></P>} />
          <Route path="reports" element={<P any={['reports.sales', 'reports.ownSales', 'reports.financial', 'reports.inventory', 'profit.view']}><Reports /></P>} />
          <Route path="employees" element={<P any={['employees.manage']}><Employees /></P>} />
          <Route path="features" element={<P any={['features.manage']}><Features /></P>} />
          <Route path="catalog" element={<P any={['books.manage']}><Catalog /></P>} />
          <Route path="customers" element={<P any={['customers.edit', 'pos.sell', 'payments.view']}><Customers /></P>} />
          <Route path="banners" element={<P any={['banners.manage']}><Banners /></P>} />
          <Route path="quotations" element={<P any={['quotations.create', 'quotations.viewAll', 'quotations.approve', 'quotations.convert']}><Quotations /></P>} />
          <Route path="quotations/new" element={<P any={['quotations.create']}><QuotationForm /></P>} />
          <Route path="quotations/:id/edit" element={<P any={['quotations.create']}><QuotationForm /></P>} />
          <Route path="quotations/:id" element={<P any={['quotations.create', 'quotations.viewAll', 'quotations.approve', 'quotations.convert']}><QuotationView /></P>} />
          <Route path="settings" element={<P any={['settings.view']}><Settings /></P>} />
          <Route path="audit" element={<P any={['audit.view', 'audit.viewLimited']}><Audit /></P>} />
        </Route>

        <Route path="pos" element={<P any={['pos.sell']}><POSLayout /></P>}>
          <Route index element={<POS />} />
        </Route>

        <Route path="*" element={<div className="p-10 text-center">Page not found. <Link className="link" to="/">Home</Link></div>} />
      </Routes>
    </Suspense>
  );
}
