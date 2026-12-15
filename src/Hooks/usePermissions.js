import useAuth from './useAuth';

// UI convenience only - the backend enforces every permission again.
// "Staff" means any employee role (manager, cashier, staff ... as well as the older roles): everybody except customers.
export default function usePermissions() {
  const { user, permissions } = useAuth();
  const can = (...needed) => permissions.includes('*') || needed.some((p) => permissions.includes(p));
  return { can, role: user?.role, isStaff: !!user && user.role !== 'customer', isSuperAdmin: user?.role === 'super_admin' };
}
