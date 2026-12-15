// rounded to the paisa first, so float noise (-0.0000001) never shows as "-0.00"; a loss shows as -৳1,200.00
export const money = (n) => {
  const c = Math.round((Number(n) || 0) * 100);
  const text = (Math.abs(c) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${c < 0 ? '-' : ''}৳${text}`;
};
export const date = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' }) : '');
export const dateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' }) : '');
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' }).format(new Date());
export const monthStart = () => `${today().slice(0, 8)}01`;
// unique id so a double-click / retry can never create two sales
export const requestId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
export const errMsg = (e) => e?.response?.data?.details?.[0]?.message
  ? `${e.response.data.message}: ${e.response.data.details[0].message}`
  : e?.response?.data?.message || e?.message || 'Something went wrong';
