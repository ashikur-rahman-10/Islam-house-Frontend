import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FaSearch } from "react-icons/fa";
import { fetchBooks } from "../api/booksApi";
import { money } from "../utils/format";
import useSite from "../Hooks/useSite";

// Type a book name in Bangla or English: suggestions appear while typing, Enter opens the full results.
const SearchBox = ({ initial = "", className = "" }) => {
    const navigate = useNavigate();
    const { L } = useSite();
    const [text, setText] = useState(initial);
    const [debounced, setDebounced] = useState("");
    const [open, setOpen] = useState(false);
    const boxRef = useRef(null);

    useEffect(() => {
        const t = setTimeout(() => setDebounced(text.trim()), 300);
        return () => clearTimeout(t);
    }, [text]);

    const { data, isFetching } = useQuery({
        queryKey: ["suggest", debounced],
        queryFn: () => fetchBooks({ q: debounced, limit: 6 }),
        enabled: debounced.length > 0 && open,
        staleTime: 30000,
    });

    const submit = (e) => {
        e.preventDefault();
        setOpen(false);
        if (text.trim()) navigate(`/books?q=${encodeURIComponent(text.trim())}`);
    };

    return (
        <div
            ref={boxRef}
            className={`relative ${className}`}
            onBlur={(e) => {
                if (!boxRef.current?.contains(e.relatedTarget)) setOpen(false);
            }}
        >
            <form onSubmit={submit} role="search" className="join w-full">
                <input
                    className="input input-bordered join-item w-full"
                    placeholder={`Search ${L.itemsLower}…`}
                    aria-label={`Search ${L.itemsLower}`}
                    value={text}
                    onChange={(e) => {
                        setText(e.target.value);
                        setOpen(true);
                    }}
                    onFocus={() => setOpen(true)}
                />
                <button className="btn btn-primary join-item" aria-label="Search">
                    <FaSearch />
                </button>
            </form>

            {open && debounced && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-base-100 rounded-box shadow-xl border border-base-300 z-50 max-h-96 overflow-auto">
                    {isFetching && <div className="skeleton h-12 m-2" aria-busy="true" />}
                    {data?.items?.map((b) => (
                        <Link key={b._id} to={`/books/${b.slug}`} onClick={() => setOpen(false)} className="flex gap-3 p-2 hover:bg-base-200 items-center">
                            <div className="w-10 h-14 bg-base-200 rounded overflow-hidden shrink-0">
                                {b.coverImages?.[0] && <img src={b.coverImages[0]} alt="" className="w-full h-full object-cover" loading="lazy" />}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="font-medium truncate">{b.title}</div>
                                {b.titleAlt && <div className="text-xs opacity-60 truncate">{b.titleAlt}</div>}
                                <div className="text-xs opacity-70 truncate">{b.authors?.map((a) => a.name).join(", ")}</div>
                            </div>
                            <div className="text-sm font-semibold text-primary shrink-0">{money(b.price)}</div>
                        </Link>
                    ))}
                    {data && !data.items.length && !isFetching && (
                        <div className="p-3 text-sm opacity-70">No {L.itemLower} found. Try the other language, fewer words, or a {L.creator.toLowerCase()} name.</div>
                    )}
                    {data?.total > 0 && (
                        <Link to={`/books?q=${encodeURIComponent(debounced)}`} onClick={() => setOpen(false)} className="block text-center p-2 text-sm text-primary font-medium border-t border-base-300 hover:bg-base-200">
                            See all {data.total} results
                        </Link>
                    )}
                </div>
            )}
        </div>
    );
};

export default SearchBox;
