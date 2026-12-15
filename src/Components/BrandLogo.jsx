import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicSettings } from "../api/booksApi";
import defaultLogo from "../assets/Images/logo.png";
import lightLogo from "../assets/Images/logo-light.png";
import { cacheLogo, getCachedSettings } from "../utils/brand";

// The logo chosen in Settings (company.logoUrl), or the built-in Islam House logo.
export const useLogo = () => {
    const { data } = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings, staleTime: 300000 });
    const custom = data?.company?.logoUrl || "";
    useEffect(() => {
        if (data) cacheLogo(custom);
    }, [data, custom]);
    return { custom, name: data?.company?.name || getCachedSettings()?.company?.name || "Islam House Publications" };
};

// variant "full": normal logo. variant "light": for dark backgrounds (a custom logo is placed on a white card).
const BrandLogo = ({ variant = "full", className = "" }) => {
    const { custom, name } = useLogo();
    const [failed, setFailed] = useState(false);
    const useCustom = custom && !failed; // a broken link falls back to the built-in logo

    if (variant === "light") {
        return useCustom ? (
            <span className="inline-block bg-white rounded-lg p-2">
                <img src={custom} alt={name} className={className} onError={() => setFailed(true)} />
            </span>
        ) : (
            <img src={lightLogo} alt={name} className={className} />
        );
    }
    return <img src={useCustom ? custom : defaultLogo} alt={name} className={className} onError={() => setFailed(true)} />;
};

export default BrandLogo;
