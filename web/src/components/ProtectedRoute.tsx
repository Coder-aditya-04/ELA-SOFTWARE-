import { Navigate, Outlet, useLocation } from 'react-router-dom';
import type { Role } from '@ela/shared';
import { useAuth } from '../context/AuthContext';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullScreenSpinner />;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  return <Outlet />;
}

/**
 * Sends a signed-in user to whichever route actually matches their role,
 * computed from the role itself rather than a fixed path — so it can never
 * redirect somewhere that then bounces back (the failure mode of two
 * hardcoded `redirectTo` targets pointing at each other).
 */
function RoleHome() {
  const { role } = useAuth();
  return <Navigate to={role === 'student' ? '/portal' : '/'} replace />;
}

export function RequireRole({ roles }: { roles: Role[] }) {
  const { role, loading } = useAuth();

  if (loading) return <FullScreenSpinner />;
  if (!role || !roles.includes(role)) return <RoleHome />;
  return <Outlet />;
}

function FullScreenSpinner() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-brand-2" />
    </div>
  );
}
