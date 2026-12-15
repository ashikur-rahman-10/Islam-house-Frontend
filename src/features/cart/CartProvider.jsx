import { createContext, useContext, useEffect, useMemo, useState } from 'react';

const CartContext = createContext(null);
export const useCart = () => useContext(CartContext);
const KEY = 'ihp_cart_v1';

// The cart only remembers book + quantity. Prices are ALWAYS recalculated by the server at checkout.
export default function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* storage unavailable */ } }, [items]);

  const api = useMemo(() => ({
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
  }), [items]);

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>;
}
