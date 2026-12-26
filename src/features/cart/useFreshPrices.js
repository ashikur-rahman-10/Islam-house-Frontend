import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { publicApi } from "../../Hooks/useAxiosSecure";
import { useCart } from "./CartProvider";

// Asked again when the cart or checkout is opened, when the window gets focus and every half minute.
const useFreshPrices = () => {
    const { items, reprice } = useCart();
    const ids = items.map((i) => i._id).sort().join(",");
    const { data } = useQuery({
        queryKey: ["cart-prices", ids],
        queryFn: () => publicApi.get("/books/prices", { params: { ids } }).then((r) => r.data),
        enabled: !!ids,
        refetchOnMount: "always",
        refetchOnWindowFocus: true,
        refetchInterval: 30000,
    });
    useEffect(() => {
        if (data) reprice(data.items);
    }, [data, reprice]);
};

export default useFreshPrices;
