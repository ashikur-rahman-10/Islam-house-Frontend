import React from "react";
import { Link } from "react-router-dom";

// Staff sell through the POS; the website cart and checkout are only for customers.
const StaffNoShop = () => (
    <div className="bg-base-100 rounded-box p-6 text-center grid gap-3 justify-items-center">
        <p>You are signed in with a staff account, so the cart is turned off. Sales are made from the POS.</p>
        <Link to="/pos" className="btn btn-primary btn-sm">Open POS</Link>
    </div>
);

export default StaffNoShop;
