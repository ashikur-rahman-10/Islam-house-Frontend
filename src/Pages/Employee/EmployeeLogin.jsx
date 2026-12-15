import React from "react";
import { Link } from "react-router-dom";
import BrandLogo from "../../Components/BrandLogo";
import StaffLoginForm from "../../Components/StaffLoginForm";
import { useDocTitle } from "../../Components/Ui";

// Old staff address (/employee-login) still works; the same form now also lives on the main login page (Staff tab).
const EmployeeLogin = () => {
    useDocTitle("Staff login");
    return (
        <div className="min-h-[70vh] w-full rounded-box bg-gradient-to-br from-base-200 to-base-300 flex items-center justify-center py-12 px-4">
            <div className="w-full max-w-sm p-6 md:p-8 bg-base-100/90 text-base-content rounded-2xl shadow-2xl space-y-4">
                <BrandLogo className="h-16 w-auto mx-auto" />
                <StaffLoginForm />
                <p className="text-center text-sm"><Link to="/login" className="link">Customer? Sign in here</Link></p>
            </div>
        </div>
    );
};

export default EmployeeLogin;
