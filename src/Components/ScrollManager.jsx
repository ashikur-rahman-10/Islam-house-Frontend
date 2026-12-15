import React, { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

// Scroll behaviour on route navigation:
//  - new page (link click / navigate): jump to the top, or to #hash target if it exists
//  - back/forward (POP): restore the position that history entry had when we left it
//  - same pathname, only ?query or modal/tab state changed: do nothing
// Tabs and modals must not change the pathname, so they never trigger a reset.
const positions = new Map();

const ScrollManager = () => {
    const location = useLocation();
    const navType = useNavigationType();
    const lastPath = useRef(null);
    const lastKey = useRef(location.key);

    useEffect(() => {
        if ("scrollRestoration" in window.history) {
            window.history.scrollRestoration = "manual";
        }
    }, []);

    useLayoutEffect(() => {
        // remember where the page we are leaving was scrolled to
        const leavingKey = lastKey.current;
        const leavingY = window.scrollY;
        if (leavingKey !== location.key) {
            positions.set(leavingKey, leavingY);
        }
        lastKey.current = location.key;

        const samePath = lastPath.current === location.pathname;
        lastPath.current = location.pathname;

        if (navType === "POP") {
            const y = positions.get(location.key) ?? 0;
            // lazy routes may not have rendered yet; retry for a short moment
            let tries = 0;
            const restore = () => {
                window.scrollTo(0, y);
                if (Math.abs(window.scrollY - y) > 2 && tries++ < 10) {
                    requestAnimationFrame(restore);
                }
            };
            restore();
            return;
        }

        if (location.hash) {
            const el = document.getElementById(decodeURIComponent(location.hash.slice(1)));
            if (el) {
                el.scrollIntoView();
                return;
            }
        }

        if (!samePath) {
            window.scrollTo(0, 0);
        }
    }, [location, navType]);

    return null;
};

export default ScrollManager;
