import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaFilter } from "react-icons/fa";
import { fetchBooks, fetchCatalog } from "../../api/booksApi";
import BookCard from "../../Components/BookCard";
import { SkeletonCards } from "../../Components/Skeleton";
import { ErrorBox, Pager, useDocTitle } from "../../Components/Ui";
import useSite from "../../Hooks/useSite";

const Books = () => {
    const { L, catalog } = useSite();
    useDocTitle(L.items);
    const [sp, setSp] = useSearchParams();
    const [showFilters, setShowFilters] = useState(false);
    const params = Object.fromEntries(sp.entries());
    const page = Number(params.page) || 1;

    const set = (k, v) => {
        const n = new URLSearchParams(sp);
        v ? n.set(k, v) : n.delete(k);
        n.delete("page");
        setSp(n);
    };
    const clear = () => setSp(params.q ? { q: params.q } : {});
    const activeFilters = ["category", "author", "publisher", "minPrice", "maxPrice", "inStock", "offers", "featured", "package", "new"].filter((k) => params[k]);

    const books = useQuery({ queryKey: ["books", params], queryFn: () => fetchBooks({ ...params, limit: 12 }), refetchOnMount: "always", refetchOnWindowFocus: true, refetchInterval: 30000, placeholderData: (previous) => previous });
    const cats = useQuery({ queryKey: ["catalog", "categories"], queryFn: () => fetchCatalog("categories"), staleTime: 300000 });
    const authors = useQuery({ queryKey: ["catalog", "authors"], queryFn: () => fetchCatalog("authors"), staleTime: 300000 });
    const pubs = useQuery({ queryKey: ["catalog", "publishers"], queryFn: () => fetchCatalog("publishers"), staleTime: 300000 });

    const select = (key, label, list) => (
        <label className="flex flex-col gap-1 text-sm">
            {label}
            <select className="select select-bordered select-sm w-full" value={params[key] || ""} onChange={(e) => set(key, e.target.value)}>
                <option value="">All</option>
                {list?.map((x) => <option key={x._id} value={x._id}>{x.name}</option>)}
            </select>
        </label>
    );

    const filters = (
        <aside className="bg-base-100 border border-base-300 rounded-box p-4 space-y-4 h-fit lg:sticky lg:top-[calc(var(--header-h,120px)+1rem)]" aria-label="Filters">
            <div className="flex items-center justify-between">
                <h2 className="font-bold text-primary">Filters</h2>
                {activeFilters.length > 0 && <button className="text-xs text-error hover:underline" onClick={clear}>Clear all</button>}
            </div>
            <div>
                <div className="text-sm font-semibold mb-1">{L.category}</div>
                <ul className="space-y-1 max-h-56 overflow-auto text-sm">
                    <li><button className={`w-full text-left px-2 py-1 rounded ${!params.category ? "bg-secondary font-medium" : "hover:bg-base-200"}`} onClick={() => set("category", "")}>All {L.categories.toLowerCase()}</button></li>
                    {cats.data?.map((c) => (
                        <li key={c._id}><button className={`w-full text-left px-2 py-1 rounded ${params.category === c._id ? "bg-secondary font-medium" : "hover:bg-base-200"}`} onClick={() => set("category", c._id)}>{c.name}</button></li>
                    ))}
                </ul>
            </div>
            {catalog.showCreator && select("author", L.creator, authors.data)}
            {catalog.showPublisher && select("publisher", L.publisher, pubs.data)}
            <div className="text-sm">
                <div className="mb-1">Price (৳)</div>
                <div className="flex gap-2">
                    <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" className="input input-bordered input-sm w-full" defaultValue={params.minPrice || ""} onBlur={(e) => set("minPrice", e.target.value)} onKeyDown={(e) => e.key === "Enter" && set("minPrice", e.currentTarget.value)} />
                    <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" className="input input-bordered input-sm w-full" defaultValue={params.maxPrice || ""} onBlur={(e) => set("maxPrice", e.target.value)} onKeyDown={(e) => e.key === "Enter" && set("maxPrice", e.currentTarget.value)} />
                </div>
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={params.inStock === "true"} onChange={(e) => set("inStock", e.target.checked ? "true" : "")} /> In stock only</label>
            <label className="flex items-center gap-2 text-sm cursor-pointer"><input type="checkbox" className="checkbox checkbox-sm checkbox-primary" checked={params.offers === "true"} onChange={(e) => set("offers", e.target.checked ? "true" : "")} /> Offers only</label>
        </aside>
    );

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b-2 border-primary/30 pb-2">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-primary">{params.q ? `Results for “${params.q}”` : `All ${L.itemsLower}`}</h1>
                    {books.data && <p className="text-sm opacity-70">{books.data.total} {books.data.total === 1 ? L.itemLower : L.itemsLower}</p>}
                </div>
                <div className="flex items-center gap-2">
                    <button className="btn btn-outline btn-primary btn-sm lg:hidden" aria-expanded={showFilters} onClick={() => setShowFilters(!showFilters)}>
                        <FaFilter /> Filters {activeFilters.length > 0 && <span className="badge badge-primary badge-sm">{activeFilters.length}</span>}
                    </button>
                    <select className="select select-bordered select-sm" aria-label="Sort" value={params.sort || "newest"} onChange={(e) => set("sort", e.target.value)}>
                        <option value="newest">Newest</option>
                        <option value="price_asc">Price: low to high</option>
                        <option value="price_desc">Price: high to low</option>
                        <option value="title">Title A–Z</option>
                    </select>
                </div>
            </div>

            <div className="grid lg:grid-cols-[260px_1fr] gap-4 items-start">
                <div className={`${showFilters ? "block" : "hidden"} lg:block`}>{filters}</div>
                <div className="min-w-0">
                    {books.isLoading ? (
                        <SkeletonCards count={8} />
                    ) : books.error ? (
                        <ErrorBox error={books.error} retry={books.refetch} />
                    ) : (
                        <>
                            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                                {books.data.items.map((b) => <BookCard key={b._id} book={b} />)}
                            </div>
                            {!books.data.items.length && (
                                <div className="text-center bg-base-100 border border-base-300 rounded-box py-12 px-4 space-y-2">
                                    <p className="font-semibold">No {L.itemsLower} found{params.q ? ` for “${params.q}”` : ""}.</p>
                                    <p className="text-sm opacity-70">{catalog.preset === "books" ? "Search works in Bangla, English and Banglish. " : ""}Try another spelling, fewer words, or a {L.creator.toLowerCase()} name{activeFilters.length ? ", or clear the filters" : ""}.</p>
                                    {activeFilters.length > 0 && <button className="btn btn-primary btn-sm" onClick={clear}>Clear filters</button>}
                                </div>
                            )}
                            <div className="mt-4 flex justify-center">
                                <Pager data={books.data} page={page} setPage={(p) => { const n = new URLSearchParams(sp); n.set("page", p); setSp(n); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Books;
