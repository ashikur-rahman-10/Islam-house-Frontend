import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchPublicSettings } from "../api/booksApi";
import { labelsOf, mergeSettings } from "../utils/siteConfig";

// One place for everything the shop owner can customise: name, texts, theme and the product wording (Book / Medicine / Product ...).
const useSite = () => {
    const { data } = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings, staleTime: 60000 });
    return useMemo(() => {
        const s = mergeSettings(data);
        return { ...s, name: s.company.name, L: labelsOf(s.catalog), loaded: !!data };
    }, [data]);
};

export default useSite;
