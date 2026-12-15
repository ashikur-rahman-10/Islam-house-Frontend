import React from "react";
import { dateTime } from "../utils/format";

export const ORDER_STEPS = ["placed", "confirmed", "processing", "shipped", "delivered"];

// Phone: one step per row (nothing can overlap). Tablet and up: one row with all five steps.
const OrderTracker = ({ status, history = [] }) => {
    const idx = ORDER_STEPS.indexOf(status);
    const when = (s) => history.find((h) => h.status === s)?.at;
    return (
        <ul className="steps steps-vertical sm:steps-horizontal w-full" aria-label="Order progress">
            {ORDER_STEPS.map((s, i) => (
                <li key={s} className={`step ${i <= idx ? "step-primary" : ""}`} aria-current={i === idx ? "step" : undefined}>
                    <span className="text-left sm:text-center">
                        <span className="block font-medium capitalize">{s}</span>
                        {when(s) && <span className="block text-xs opacity-60">{dateTime(when(s))}</span>}
                    </span>
                </li>
            ))}
        </ul>
    );
};

export default OrderTracker;
