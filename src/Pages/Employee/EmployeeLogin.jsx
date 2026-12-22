import React, { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import BrandLogo from "../../Components/BrandLogo";
import StaffLoginForm from "../../Components/StaffLoginForm";
import GoogleSignIn from "../../Components/GoogleSignIn";
import useAuth from "../../Hooks/useAuth";
import usePermissions from "../../Hooks/usePermissions";
import { useDocTitle } from "../../Components/Ui";

// Admin / staff sign in: username + password, or Google (for accounts that sign in with Google).
const EmployeeLogin = () => {
    useDocTitle("Admin login");
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isStaff } = usePermissions();
    // someone who signed in with Google but is not staff has nothing to do here
    useEffect(() => {
        if (user && !isStaff) navigate("/", { replace: true });
    }, [user, isStaff]); // eslint-disable-line react-hooks/exhaustive-deps
    return (
        <div className="min-h-[70vh] w-full rounded-box bg-gradient-to-br from-base-200 to-base-300 flex items-center justify-center py-12 px-4">
            <div className="w-full max-w-sm p-6 md:p-8 bg-base-100/90 text-base-content rounded-2xl shadow-2xl space-y-4">
                <BrandLogo className="h-16 w-auto mx-auto" />
                <StaffLoginForm />
                <div className="divider text-xs opacity-70 my-1">or</div>
                <GoogleSignIn />
                <p className="text-center text-sm"><Link to="/login" className="link">Customer? Sign in here</Link></p>
            </div>
        </div>
    );
};

export default EmployeeLogin;
