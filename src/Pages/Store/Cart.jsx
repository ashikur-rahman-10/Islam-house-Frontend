import { Link } from 'react-router-dom';
import usePermissions from '../../Hooks/usePermissions';
import StaffNoShop from '../../Components/StaffNoShop';
import useFreshPrices from '../../features/cart/useFreshPrices';
import { useCart } from '../../features/cart/CartProvider';
import { money } from '../../utils/format';
import { useDocTitle } from '../../Components/Ui';
import useSite from '../../Hooks/useSite';

export default function Cart() {
  useDocTitle('Cart');
  const cart = useCart();
  const { L } = useSite();
  const { isStaff } = usePermissions();
  useFreshPrices();
  if (isStaff) return <StaffNoShop />;
  if (!cart.items.length) return <div className="text-center py-16">Your cart is empty. <Link to="/books" className="link">Browse {L.itemsLower}</Link></div>;
  return (
    <div className="bg-base-100 p-4 rounded-box space-y-3">
      <h1 className="text-xl font-bold">Your cart</h1>
      {cart.items.map((i) => (
        <div key={i._id} className="flex items-center gap-3 border-b pb-2">
          <div className="flex-1"><Link to={`/books/${i.slug}`} className="font-medium">{i.title}</Link><div className="text-sm opacity-70">{money(i.price)}</div></div>
          <input type="number" min="1" max={i.max} className="input input-bordered input-sm w-20" value={i.quantity} onChange={(e) => cart.setQty(i._id, Number(e.target.value) || 1)} />
          <div className="w-24 text-right">{money(i.price * i.quantity)}</div>
          <button className="btn btn-ghost btn-sm" onClick={() => cart.remove(i._id)}>✕</button>
        </div>
      ))}
      <div className="flex justify-between items-center pt-2">
        <div><div className="font-bold text-lg">Subtotal: {money(cart.subtotal)}</div><div className="text-xs opacity-70">Shipping is added at checkout; final prices are confirmed by the server.</div></div>
        <Link to="/checkout" className="btn btn-primary">Checkout</Link>
      </div>
    </div>
  );
}
