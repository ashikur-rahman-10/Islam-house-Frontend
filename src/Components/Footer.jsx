import React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaEnvelope, FaMapMarkerAlt, FaPhoneAlt } from "react-icons/fa";
import BrandLogo from "./BrandLogo";
import { fetchPublicSettings } from "../api/booksApi";
import useSite from "../Hooks/useSite";

import { openCookieSettings } from "../utils/consent";
const Col = ({ title, children }) => (
    <div>
        <h3 className="font-semibold text-base mb-3 text-primary-content">{title}</h3>
        <ul className="space-y-2 text-sm opacity-80">{children}</ul>
    </div>
);

const Footer = () => {
    const { data } = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings, staleTime: 300000 });
    const { site, L } = useSite();
    const c = data?.company || {};
    const methods = data?.paymentMethods || {};
    return (
        <footer className="bg-neutral text-neutral-content mt-10">
            <div className="max-w-7xl mx-auto px-4 py-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-3">
                    <BrandLogo variant="light" className="h-16 w-auto" />
                    <p className="text-sm opacity-80">{site.footerAbout || site.tagline}</p>
                    <ul className="space-y-2 text-sm opacity-80">
                        {c.phone && <li className="flex items-center gap-2"><FaPhoneAlt /> {c.phone}</li>}
                        {c.address && <li className="flex items-start gap-2"><FaMapMarkerAlt className="mt-1 shrink-0" /> {c.address}</li>}
                        <li className="flex items-center gap-2"><FaEnvelope /> <Link to="/info/contact" className="hover:underline">Send us a message</Link></li>
                    </ul>
                </div>
                <Col title="Shop">
                    <li><Link to="/books" className="hover:underline">All {L.items}</Link></li>
                    <li><Link to="/books?offers=true" className="hover:underline">Offers</Link></li>
                    <li><Link to="/books?sort=newest" className="hover:underline">New arrivals</Link></li>
                    <li><Link to="/books?featured=true" className="hover:underline">Featured</Link></li>
                </Col>
                <Col title="Customer service">
                    <li><Link to="/account/orders" className="hover:underline">My orders</Link></li>
                    <li><Link to="/info/faq" className="hover:underline">FAQ</Link></li>
                    <li><Link to="/info/returns" className="hover:underline">Return policy</Link></li>
                    <li><Link to="/info/contact" className="hover:underline">Contact us</Link></li>
                </Col>
                <Col title="We accept">
                    {methods.cod && <li>Cash on delivery</li>}
                    {methods.bkash && <li>bKash</li>}
                    {methods.nagad && <li>Nagad</li>}
                    {methods.rocket && <li>Rocket</li>}
                    {methods.bank && <li>Bank transfer</li>}
                    {!data && <li>Cash on delivery</li>}
                </Col>
            </div>
            <div className="border-t border-white/10 text-center text-xs py-4 opacity-70">
                © {new Date().getFullYear()} {c.name || "Islam House Publications"}. All rights reserved.
                <button type="button" className="link ml-3" onClick={openCookieSettings}>Cookie settings</button>
                <Link to="/employee-login" className="link ml-3">Staff login</Link>
            </div>
        </footer>
    );
};

export default Footer;
