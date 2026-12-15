import React, { useCallback, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";

const SPEED = 28; // pixels per second: slow and calm

// One row of categories that drifts slowly right, then back left, by itself.
// It stops while you touch, hover or focus it (or while the tab/row is not visible), and picks up again after a moment.
// You can always swipe, drag the scroll bar or use the arrows. People who asked their device for "reduced motion" get no auto-move.
const CategoryMarquee = ({ items, Icon }) => {
    const row = useRef(null);
    const state = useRef({ pos: 0, dir: 1, pausedUntil: 0, hover: false, visible: true });

    const pause = useCallback((ms = 2500) => { state.current.pausedUntil = Date.now() + ms; }, []);

    useEffect(() => {
        const el = row.current;
        if (!el) return undefined;
        const s = state.current;
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        let raf; let last = performance.now();

        const tick = (now) => {
            const dt = Math.min(0.1, (now - last) / 1000); last = now;
            const max = el.scrollWidth - el.clientWidth;
            if (!reduce && s.visible && !s.hover && !document.hidden && Date.now() > s.pausedUntil && max > 4) {
                s.pos += s.dir * SPEED * dt; // our own decimal position: phones round scrollLeft to whole pixels
                if (s.pos >= max) { s.pos = max; s.dir = -1; } else if (s.pos <= 0) { s.pos = 0; s.dir = 1; }
                el.scrollLeft = s.pos;
            }
            raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);

        // the person scrolled by hand: continue from where they left it
        const onScroll = () => { if (Math.abs(el.scrollLeft - s.pos) > 2) { s.pos = el.scrollLeft; pause(); } };
        const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; }, { threshold: 0.1 });
        io.observe(el);
        el.addEventListener("scroll", onScroll, { passive: true });
        return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("scroll", onScroll); };
    }, [pause, items.length]);

    const nudge = (dir) => {
        const el = row.current;
        pause(4000);
        el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.7), behavior: "smooth" });
    };

    return (
        <div className="relative group" onMouseEnter={() => { state.current.hover = true; }} onMouseLeave={() => { state.current.hover = false; pause(800); }}
            onTouchStart={() => pause(4000)} onFocus={() => pause(6000)}>
            <div ref={row} className="flex gap-3 overflow-x-auto no-scrollbar pb-1" role="list" aria-label="Categories" style={{ scrollbarWidth: "none" }}>
                {items.map((c) => (
                    <Link key={c._id} role="listitem" to={`/books?category=${c._id}`}
                        className="shrink-0 w-36 sm:w-44 flex flex-col items-center gap-2 bg-base-100 border border-base-300 rounded-box p-4 text-center hover:bg-secondary hover:border-primary transition min-h-[6.5rem]">
                        <Icon className="text-2xl text-primary" />
                        <span className="text-sm font-medium line-clamp-2">{c.name}</span>
                    </Link>
                ))}
            </div>
            <button type="button" aria-label="Scroll categories left" onClick={() => nudge(-1)} className="btn btn-circle btn-sm bg-base-100/90 border-base-300 shadow absolute left-1 top-1/2 -translate-y-1/2 hidden sm:flex"><FaChevronLeft /></button>
            <button type="button" aria-label="Scroll categories right" onClick={() => nudge(1)} className="btn btn-circle btn-sm bg-base-100/90 border-base-300 shadow absolute right-1 top-1/2 -translate-y-1/2 hidden sm:flex"><FaChevronRight /></button>
        </div>
    );
};

export default CategoryMarquee;
