import { Link, Outlet } from 'react-router-dom';
import useAuth from '../Hooks/useAuth';

export default function POSLayout() {
  const { user } = useAuth();
  return (
    <div className="min-h-screen bg-base-200">
      <div className="navbar bg-base-100 shadow-sm no-print">
        <div className="flex-1 font-bold px-2">POS — {user?.name}</div>
        <Link to="/admin" className="btn btn-ghost btn-sm">Admin</Link>
        <Link to="/" className="btn btn-ghost btn-sm">Store</Link>
      </div>
      <Outlet />
    </div>
  );
}
