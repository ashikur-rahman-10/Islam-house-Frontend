import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
const KEY = 'ihp_cart_v1';

// The cart only remembers book + quantity. Prices are ALWAYS recalculated by the server at checkout.
export default function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable */ } }, [items]);

  // today's prices replace the remembered ones; an item no longer on sale keeps its line (checkout will say so)
  const reprice = useCallback((list) => setItems((cur) => {
    const now = new Map(list.map((b) => [b._id, b.price]));
    if (!cur.some((i) => now.has(i._id) && now.get(i._id) !== i.price)) return cur;
    return cur.map((i) => (now.has(i._id) ? { ...i, price: now.get(i._id) } : i));
  }), []);

  const api = useMemo(() => ({
    reprice,
    items,
    count: items.reduce((s, i) => s + i.quantity, 0),
    subtotal: items.reduce((s, i) => s + i.price * i.quantity, 0),
    add: (book, qty = 1) => setItems((cur) => {
      const max = book.maxOrderQty ?? 20;
      const found = cur.find((i) => i._id === book._id);
      if (found) return cur.map((i) => (i._id === book._id ? { ...i, price: book.price, quantity: Math.min(max, i.quantity + qty) } : i));
      return [...cur, { _id: book._id, slug: book.slug, title: book.title, price: book.price, cover: book.coverImages?.[0], max, quantity: Math.min(max, qty) }];
    }),
    setQty: (id, quantity) => setItems((cur) => cur.map((i) => (i._id === id ? { ...i, quantity: Math.max(1, Math.min(i.max || 20, quantity)) } : i))),
    remove: (id) => setItems((cur) => cur.filter((i) => i._id !== id)),
    clear: () => setItems([]),
  }), [items, reprice]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}
