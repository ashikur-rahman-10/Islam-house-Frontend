export const ROLE_LABELS = {
    super_admin: "Super Admin", admin: "Admin", manager: "Manager", cashier: "Cashier", staff: "Staff",
    sales_executive: "Sales Executive", accountant: "Accountant", warehouse_manager: "Warehouse Manager",
};
export const roleName = (r) => ROLE_LABELS[r] || String(r || "").replace(/_/g, " ");
// the roles a person may hand out: only Super Admin can create Admin / Super Admin accounts (the server checks this too)
export const assignableRoles = (actorRole) => Object.keys(ROLE_LABELS).filter((r) => actorRole === "super_admin" || !["super_admin", "admin"].includes(r));
