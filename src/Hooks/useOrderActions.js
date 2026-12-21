import useAxiosSecure from './useAxiosSecure';
import { setOrderStatus } from '../api/ordersApi';
import { act, confirm } from '../Components/Ui';

// the next step of an online order, and what the button for it says
export const NEXT = { placed: 'confirmed', confirmed: 'processing', processing: 'shipped', shipped: 'delivered' };
export const NEXT_LABEL = { placed: 'Confirm order', confirmed: 'Start processing', processing: 'Mark shipped', shipped: 'Mark delivered' };

// move an order forward / cancel it (with the same safety questions everywhere)
const useOrderActions = (reload) => {
  const api = useAxiosSecure();
  const advance = async (o) => {
    const next = NEXT[o.orderStatus];
    const text = next === 'shipped' ? 'Shipping creates the invoice and removes the items from stock.' : next === 'delivered' && o.paymentMethod === 'cod' ? 'Confirm only after receiving the cash.' : '';
    if (!(await confirm(`Mark ${o.orderNumber} as ${next}?`, text))) return;
    const body = { status: next, ...(next === 'delivered' && o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? { collect: { method: 'cash' } } : {}) };
    if (await act(() => setOrderStatus(api, o._id, body), `Order ${next}`)) reload();
  };
  const cancel = async (o) => {
    if (await confirm(`Cancel ${o.orderNumber}?`, 'Reserved stock will be released.', 'Cancel order') && await act(() => setOrderStatus(api, o._id, { status: 'cancelled' }), 'Cancelled')) reload();
  };
  return { advance, cancel };
};

export default useOrderActions;
