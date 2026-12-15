import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import useAxiosSecure from '../../Hooks/useAxiosSecure';
import { myOrders } from '../../api/ordersApi';
import { Badge, DataTable, ErrorBox, Pager, Spinner, useDocTitle } from '../../Components/Ui';
import { date, money } from '../../utils/format';

export default function MyOrders() {
  useDocTitle('My orders');
  const api = useAxiosSecure();
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ['my-orders', page], queryFn: () => myOrders(api, { page }) });
  if (isLoading) return <Spinner />;
  if (error) return <ErrorBox error={error} retry={refetch} />;
  return (
    <div className="space-y-3"><h1 className="text-xl font-bold">My orders</h1>
      <DataTable rows={data.items} empty="You have not placed any orders yet." columns={[
        { key: 'orderNumber', label: 'Order', render: (o) => <Link className="link" to={`/account/orders/${o._id}`}>{o.orderNumber}</Link> },
        { key: 'createdAt', label: 'Date', render: (o) => date(o.createdAt) },
        { key: 'grandTotal', label: 'Total', render: (o) => money(o.grandTotal) },
        { key: 'orderStatus', label: 'Status', render: (o) => <Badge status={o.orderStatus} /> },
        { key: 'paymentStatus', label: 'Payment', render: (o) => <Badge status={o.paymentStatus} /> },
      ]} />
      <Pager data={data} page={page} setPage={setPage} />
    </div>
  );
}
