// The same rule as the server (utils/priceRules.js): the server's result is the one that is saved.
export const ROUND_TO = 5;

export const discountedPrice = (mrp, type, value) => {
    if (!(mrp > 0) || !(value > 0)) return null;
    const raw = type === "percent" ? mrp * (1 - value / 100) : mrp - value;
    if (raw <= 0) return null;
    let price = Math.round(raw / ROUND_TO) * ROUND_TO;
    if (price >= mrp || price <= 0) price = Math.round(raw);
    return price < mrp && price > 0 ? price : null;
};
