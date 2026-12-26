import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQueries, useQuery } from "@tanstack/react-query";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { fetchBestsellers, fetchBook, fetchBooks, fetchCatalog } from "../../api/booksApi";
import { getRecent } from "../../utils/consent";
import BannerSlider from "../../Components/BannerSlider";
import CategoryMarquee from "../../Components/CategoryMarquee";
import BookCard from "../../Components/BookCard";
import { SkeletonCards } from "../../Components/Skeleton";
import { useDocTitle } from "../../Components/Ui";
import useSite from "../../Hooks/useSite";
import { featureIcon, presetIcon } from "../../utils/icons";

const TONES = ["from-primary to-neutral", "from-neutral to-primary", "from-primary via-primary to-neutral"];

const Hero = ({ slides, Icon }) => {
    const [i, setI] = useState(0);
    const [paused, setPaused] = useState(false);
    const count = slides.length || 1;
    useEffect(() => {
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (paused || reduce || count < 2) return undefined;
        const t = setInterval(() => setI((n) => (n + 1) % count), 6000);
        return () => clearInterval(t);
    }, [paused, count]);
    if (!slides.length) return null;
    const s = slides[i % count];
    const go = (d) => setI((n) => (n + d + count) % count);
    return (
        <section
            className={`relative overflow-hidden rounded-box bg-gradient-to-r ${TONES[i % TONES.length]} text-primary-content`}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            aria-roledescription="carousel"
            aria-label="Highlights"
        >
            <div className="px-6 sm:px-12 py-10 sm:py-16 max-w-2xl relative z-10 min-h-[220px]" aria-live="polite">
                <h1 className="text-3xl sm:text-5xl font-bold leading-tight">{s.title}</h1>
                {s.text && <p className="mt-3 text-base sm:text-lg opacity-90">{s.text}</p>}
                {s.cta && <Link to={s.to || "/books"} className="btn btn-accent mt-6">{s.cta}</Link>}
            </div>
            <Icon className="absolute right-6 sm:right-16 top-1/2 -translate-y-1/2 text-[8rem] sm:text-[14rem] opacity-15" aria-hidden="true" />
            {count > 1 && (
                <>
                    <button className="btn btn-circle btn-sm btn-ghost absolute left-2 top-1/2 -translate-y-1/2 hidden sm:flex" aria-label="Previous slide" onClick={() => go(-1)}><FaChevronLeft /></button>
                    <button className="btn btn-circle btn-sm btn-ghost absolute right-2 top-1/2 -translate-y-1/2 hidden sm:flex" aria-label="Next slide" onClick={() => go(1)}><FaChevronRight /></button>
                    <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2">
                        {slides.map((_, n) => (
                            <button key={n} aria-label={`Slide ${n + 1}`} onClick={() => setI(n)} className={`h-2 rounded-full transition-all ${n === i % count ? "w-6 bg-accent" : "w-2 bg-white/60"}`} />
                        ))}
                    </div>
                </>
            )}
        </section>
    );
};

const SectionTitle = ({ children }) => (
    <div className="border-b-2 border-primary/30 pb-2"><h2 className="text-xl sm:text-2xl font-bold text-primary">{children}</h2></div>
);

const Shelf = ({ title, query, to, fn }) => {
    const { data, isLoading } = useQuery({ queryKey: ["shelf", title], refetchOnMount: "always", refetchOnWindowFocus: true, refetchInterval: 60000, queryFn: fn || (() => fetchBooks({ ...query, limit: 8 }).then((r) => r.items)) });
    if (isLoading) return <SkeletonCards count={4} />;
    if (!data?.length) return null;
    return (
        <section className="space-y-3">
            <div className="flex items-end justify-between border-b-2 border-primary/30 pb-2">
                <h2 className="text-xl sm:text-2xl font-bold text-primary">{title}</h2>
                {to && <Link to={to} className="text-sm font-medium text-primary hover:underline">See all →</Link>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {data.map((b) => <BookCard key={b._id} book={b} />)}
            </div>
        </section>
    );
};

// Items this visitor looked at recently (only if they accepted cookies). Each one comes from the normal cached item request.
const RecentlyViewed = () => {
    const slugs = useMemo(() => getRecent(), []);
    const results = useQueries({ queries: slugs.map((s) => ({ queryKey: ["book", s], queryFn: () => fetchBook(s), refetchOnMount: "always", refetchOnWindowFocus: true, retry: false })) });
    const items = results.map((r) => r.data).filter(Boolean);
    if (!items.length) return null;
    return (
        <section className="space-y-3">
            <div className="border-b-2 border-primary/30 pb-2"><h2 className="text-xl sm:text-2xl font-bold text-primary">Recently viewed</h2></div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
                {items.map((b) => <BookCard key={b._id} book={b} />)}
            </div>
        </section>
    );
};

const Home = () => {
    useDocTitle("Home");
    const { site, catalog, L } = useSite();
    const Icon = presetIcon(catalog.preset);
    const cats = useQuery({ queryKey: ["catalog", "categories"], queryFn: () => fetchCatalog("categories"), staleTime: 300000 });
    const creators = useQuery({ queryKey: ["catalog", "authors"], queryFn: () => fetchCatalog("authors"), staleTime: 300000, enabled: catalog.showCreator });
    return (
        <div className="space-y-10">
            <BannerSlider fallback={<Hero slides={site.slides} Icon={Icon} />} />

            {site.features.length > 0 && (
                <section className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Why shop with us">
                    {site.features.map((f) => {
                        const FIcon = featureIcon(f.icon);
                        return (
                            <div key={f.title} className="flex items-center gap-3 bg-base-100 border border-base-300 rounded-box p-3">
                                <span className="grid place-items-center w-10 h-10 rounded-full bg-secondary text-secondary-content shrink-0"><FIcon /></span>
                                <div className="min-w-0"><div className="font-semibold text-sm">{f.title}</div><div className="text-xs opacity-70">{f.text}</div></div>
                            </div>
                        );
                    })}
                </section>
            )}

            {cats.data?.length > 0 && (
                <section className="space-y-3">
                    <SectionTitle>Browse by {L.category.toLowerCase()}</SectionTitle>
                    <CategoryMarquee items={cats.data.slice(0, 40)} Icon={Icon} />
                </section>
            )}

            <Shelf title={`Featured ${L.itemsLower}`} query={{ featured: "true" }} to="/books?featured=true" />
            <Shelf title="New arrivals" query={{ sort: "newest" }} to="/books?sort=newest" />
            <Shelf title="Bestsellers" fn={fetchBestsellers} />
            <Shelf title="Offers" query={{ offers: "true" }} to="/books?offers=true" />
            <RecentlyViewed />

            {catalog.showCreator && creators.data?.length > 0 && (
                <section className="space-y-3">
                    <SectionTitle>{L.creators}</SectionTitle>
                    <div className="flex flex-wrap gap-2">
                        {creators.data.slice(0, 24).map((a) => (
                            <Link key={a._id} to={`/books?author=${a._id}`} className="badge badge-lg badge-outline badge-primary hover:bg-primary hover:text-primary-content">{a.name}</Link>
                        ))}
                    </div>
                </section>
            )}
        </div>
    );
};

export default Home;
