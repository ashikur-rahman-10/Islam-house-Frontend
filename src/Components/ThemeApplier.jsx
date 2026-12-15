import { useEffect } from "react";
import useSite from "../Hooks/useSite";
import { applyTheme } from "../utils/theme";
import { applyMode } from "../utils/mode";
import useMode from "../Hooks/useMode";
import { cacheSettings } from "../utils/brand";

// Renders nothing: applies the saved theme colours to the page and remembers the settings for the next visit.
const ThemeApplier = () => {
    const site = useSite();
    const { mode, dark } = useMode();
    useEffect(() => {
        applyMode(mode);
        applyTheme(site.theme, undefined, dark);
    }, [site.theme, mode, dark]);
    useEffect(() => {
        if (site.loaded) cacheSettings({ company: site.company, site: site.site, theme: site.theme, catalog: site.catalog, paymentMethods: site.paymentMethods, shipping: site.shipping, invoice: site.invoice });
    }, [site]);
    return null;
};

export default ThemeApplier;
