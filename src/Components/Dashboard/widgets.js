// Every dashboard widget that is not a number card. Number cards come from the server with their own labels.
export const CHARTS = {
    salesTrend: { label: "Sales by day", period: true, link: "/admin/reports" },
    salesExpense: { label: "Sales and expenses, last 6 months", link: "/admin/statement" },
    topBooks: { label: "Best sellers", period: true, link: "/admin/reports" },
    salesSource: { label: "Where sales came from", period: true, link: "/admin/invoices" },
    expenseMix: { label: "This month's expenses by category", link: "/admin/expenses" },
    topDues: { label: "Highest customer dues", link: "/admin/dues" },
    lowStockList: { label: "Running out of stock", link: "/admin/stock" },
    recentInvoices: { label: "Latest invoices", link: "/admin/invoices" },
    pendingOrders: { label: "Online orders to confirm", link: "/admin/orders?status=placed" },
};

// what a person sees until they arrange their own board
export const DEFAULT_BOARD = [
    "sold", "net", "transactions", "expenses", "closingCash", "customerDue", "vendorDue", "lowStock", "profitMonth", "stockValue",
    "salesTrend", "salesExpense", "topBooks", "salesSource", "topDues", "lowStockList",
];
