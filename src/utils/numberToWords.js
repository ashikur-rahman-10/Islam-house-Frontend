// 4800 -> "Four Thousand Eight Hundred Tk Only"  (Bangladeshi grouping: Thousand, Lakh, Crore)
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const below100 = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ""}`);
const below1000 = (n) => {
    const h = Math.floor(n / 100);
    const r = n % 100;
    return [h ? `${ONES[h]} Hundred` : "", r ? below100(r) : ""].filter(Boolean).join(" ");
};

export const wholeToWords = (num) => {
    let n = Math.floor(Math.abs(num));
    if (n === 0) return "Zero";
    const parts = [];
    const crore = Math.floor(n / 10000000); n %= 10000000;
    const lakh = Math.floor(n / 100000); n %= 100000;
    const thousand = Math.floor(n / 1000); n %= 1000;
    if (crore) parts.push(`${wholeToWords(crore)} Crore`);
    if (lakh) parts.push(`${below100(lakh)} Lakh`);
    if (thousand) parts.push(`${below100(thousand)} Thousand`);
    if (n) parts.push(below1000(n));
    return parts.join(" ");
};

export const takaInWords = (amount) => {
    const cents = Math.round(Math.abs(Number(amount) || 0) * 100);
    const taka = Math.floor(cents / 100);
    const paisa = cents % 100;
    return `${wholeToWords(taka)} Tk${paisa ? ` and ${below100(paisa)} Paisa` : ""} Only`;
};
