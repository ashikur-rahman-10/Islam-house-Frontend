// Decides how a report number is shown: money (৳1,234.50), percent, or a plain count.
// Field names come from the server, so this is a name-based rule. tests/reportFormat.test.js checks every field the reports return.
const MONEYISH = /amount|total|due|sales|gross|net|billed|invoiced|collected|discount|value|cost|cogs|profit|price|paid|owed|outstanding|purchased|purchases|revenue|expenses|returns|opening|closing|collections|refunds|reversals|supplier|other|difference|paymentRecords|withdraw|retained|balance|shipping/i;
// note: a plain /count/ would also match "dis-count-s" and show discounts as a bare number
const COUNTISH = /^count$|(?<!dis)count$|invoices|units|titles|days|pct|accounts|groups|entries|damagedHeld|onHand|reserved|available|batches|level|customersWith/i;

export const isMoney = (k) => MONEYISH.test(k) && !COUNTISH.test(k);

// Colour of a number: profit is green, a loss or an amount still owed (due) is red. Anything else stays plain,
// except a negative money value, which is always red.
const PROFITISH = /profit|margin/i;
const DUEISH = /due|outstanding|owed|loss|difference/i;

export const toneOf = (key, value) => {
    if (typeof value !== "number") return "";
    const c = Math.round(value * 100);
    if (c === 0) return "";
    if (PROFITISH.test(key)) return c > 0 ? "good" : "bad";
    if (DUEISH.test(key) && !/collected/i.test(key)) return c > 0 ? "bad" : "";
    return isMoney(key) && c < 0 ? "bad" : "";
};

export const toneClass = (key, value) => ({ good: "text-success", bad: "text-error" }[toneOf(key, value)] || "");
