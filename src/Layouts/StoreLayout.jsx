import React from "react";
import { Outlet } from "react-router-dom";
import CookieConsent from "../Components/CookieConsent";
import VerifyEmailBanner from "../Components/VerifyEmailBanner";
import Navbar from "../Components/Navbar";
import Footer from "../Components/Footer";

const StoreLayout = () => {
    return (
        <div className="min-h-screen flex flex-col bg-base-200">
            <Navbar />
            <VerifyEmailBanner />
            <main className="flex-1 w-full max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-6">
                <Outlet />
            </main>
            <Footer />
            <CookieConsent />
        </div>
    );
};

export default StoreLayout;
