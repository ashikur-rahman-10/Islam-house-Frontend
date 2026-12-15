import React from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import useAuth from "../Hooks/useAuth";
import usePermissions from "../Hooks/usePermissions";
import LoadingScreen from "../Components/LoadingScreen";

// UI guards only: they decide what to SHOW. The API checks the token, the account and every permission again on each request.
const Denied = ({ text = "You do not have permission to open this page.", to = "/", label = "Home" }) => (
    <div className="p-10 text-center">
        <h2 className="text-xl font-semibold">Access denied</h2>
        <p className="opacity-70 my-2">{text}</p>
        <Link to={to} className="btn btn-sm">{label}</Link>
    </div>
);

// Customer-only pages (cart checkout, my orders, my account)
export const CustomerProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    const loc = useLocation();
    if (loading) return <LoadingScreen message="Checking your session…" />;
    if (!user) return <Navigate to="/login" state={{ from: loc.pathname }} replace />;
    if (user.role !== "customer") return <Denied text="This page is for customers. Employees use the admin panel." to="/admin" label="Open admin panel" />;
    return children;
};

// Admin panel / POS: a signed-in employee (username login, or an older staff account)
export const EmployeeProtectedRoute = ({ children }) => {
    const { user, loading, mustChangePassword } = useAuth();
    const loc = useLocation();
    if (loading) return <LoadingScreen message="Checking your session…" />;
    if (!user) return <Navigate to="/employee-login" state={{ from: loc.pathname }} replace />;
    if (user.role === "customer") return <Denied text="Customer accounts cannot open the admin panel." />;
    if (mustChangePassword && loc.pathname !== "/employee/profile") return <Navigate to="/employee/profile" replace />;
    return children;
};

export const PermissionProtectedRoute = ({ any = [], children }) => {
    const { can } = usePermissions();
    return <EmployeeProtectedRoute>{any.length === 0 || can(...any) ? children : <Denied />}</EmployeeProtectedRoute>;
};

export const SuperAdminProtectedRoute = ({ children }) => {
    const { isSuperAdmin } = usePermissions();
    return <EmployeeProtectedRoute>{isSuperAdmin ? children : <Denied text="Only the Super Admin can open this page." />}</EmployeeProtectedRoute>;
};
