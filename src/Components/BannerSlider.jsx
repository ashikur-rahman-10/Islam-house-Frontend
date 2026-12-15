import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { fetchBanners } from "../api/booksApi";

const THEMES = {
    green: "bg-gradient-to-r from-primary to-neutral text-primary-content",
    gold: "bg-gradient-to-r from-accent to-primary text-neutral",
    dark: "bg-neutral text-neutral-content",
    light: "bg-base-100 text-base-content border border-base-300",
};

const isExternal = (link) => /^https:\/\//.test(link);

const Cta = ({ banner }) =>
    banner.ctaText && banner.ctaLink ? (
        isExternal(banner.ctaLink) ? (
            <a href={banner.ctaLink} target="_blank" rel="noopener noreferrer" className="btn btn-accent mt-4 min-h-11">{banner.ctaText}</a>
        ) : (
            <Link to={banner.ctaLink} className="btn btn-accent mt-4 min-h-11">{banner.ctaText}</Link>
        )
    ) : null;

// One banner. Image banners use the mobile picture below 640px when there is one; text-only banners use the theme colours.
export const BannerView = ({ banner }) => {
    const custom = banner.theme === "custom" ? { backgroundColor: banner.bgColor, color: banner.textColor } : undefined;
    const themeClass = banner.theme === "custom" ? "" : THEMES[banner.theme] || THEMES.green;
    return (
        <div className={`relative overflow-hidden rounded-box ${themeClass}`} style={custom}>
            {banner.desktopImageUrl && (
                <picture>
                    {banner.mobileImageUrl && <source media="(max-width: 639px)" srcSet={banner.mobileImageUrl} />}
                    <img src={banner.desktopImageUrl} alt={banner.title || ""} className="w-full h-auto block min-h-[160px] object-cover" loading="eager" />
                </picture>
            )}
            {(banner.title || banner.description || banner.ctaText) && (
                <div className={banner.desktopImageUrl ? "absolute inset-0 flex flex-col justify-center px-5 sm:px-12 max-w-2xl bg-gradient-to-r from-black/50 to-transparent text-white" : "px-5 sm:px-12 py-8 sm:py-14 max-w-2xl min-h-[180px]"}>
                    {banner.title && <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold leading-tight">{banner.title}</h1>}
                    {banner.description && <p className="mt-2 text-sm sm:text-lg opacity-90">{banner.description}</p>}
                    <Cta banner={banner} />
                </div>
            )}
        </div>
    );
};

const BannerSlider = ({ fallback = null }) => {
    const { data, isLoading } = useQuery({ queryKey: ["banners"], queryFn: fetchBanners, staleTime: 60000 });
    const [i, setI] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = data?.length || 0;
    useEffect(() => {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (paused || reduce || count < 2) return undefined;
        const t = setInterval(() => setI((n) => (n + 1) % count), 6000);
        return () => clearInterval(t);
    }, [paused, count]);

    if (isLoading) return <div className="skeleton h-48 sm:h-72 w-full rounded-box" />;
    if (!count) return fallback; // feature off, or nothing scheduled right now: keep the normal slider
    const go = (d) => setI((n) => (n + d + count) % count);
    return (
        <section className="relative" aria-roledescription="carousel" aria-label="Highlights" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
            <BannerView banner={data[i % count]} />
            {count > 1 && (
                <>
                    <button className="btn btn-circle btn-sm btn-ghost absolute left-2 top-1/2 -translate-y-1/2 hidden sm:flex" aria-label="Previous banner" onClick={() => go(-1)}><FaChevronLeft /></button>
                    <button className="btn btn-circle btn-sm btn-ghost absolute right-2 top-1/2 -translate-y-1/2 hidden sm:flex" aria-label="Next banner" onClick={() => go(1)}><FaChevronRight /></button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                        {data.map((b, n) => (
                            <button key={b._id} aria-label={`Banner ${n + 1}`} onClick={() => setI(n)} className={`h-3 rounded-full transition-all ${n === i % count ? "w-6 bg-accent" : "w-3 bg-white/70"}`} />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
};

export default BannerSlider;
