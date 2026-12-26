// The same rule as the server (utils/priceRules.js): the server's result is the one that is saved.
// Whole taka, lifted to the next 5 only when 1-2 taka short of it (298 -> 300, but 302 stays 302).
export const roundDiscounted = (full, raw) => {
    if (raw <= 0 || raw >= full) return Math.min(raw, full);
    const whole = Math.round(raw);
    const up = Math.ceil(whole / 5) * 5;
    if (up - whole <= 2 && up < full) return up;
    return whole < full ? whole : raw;
};

export const discountedPrice = (mrp, type, value) => {
    if (!(mrp > 0) || !(value > 0)) return null;
    const price = roundDiscounted(mrp, type === "percent" ? mrp * (1 - value / 100) : mrp - value);
    return price > 0 && price < mrp ? price : null;
};
