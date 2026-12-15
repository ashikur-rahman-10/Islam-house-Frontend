import { useQuery } from "@tanstack/react-query";
import { fetchPublicSettings } from "../api/booksApi";

// UI convenience only: the backend refuses disabled features regardless of what the screen shows.
// While settings are loading we show everything (a flag is only "off" when the server says false).
const useFeatures = () => {
    const { data } = useQuery({ queryKey: ["public-settings"], queryFn: fetchPublicSettings, staleTime: 60000 });
    const flags = data?.featureFlags || {};
    return { flags, enabled: (key) => flags[key] !== false };
};

export default useFeatures;
