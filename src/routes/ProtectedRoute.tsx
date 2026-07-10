import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

interface ProtectedRouteProps {
  allowedRole: 'student' | 'librarian';
}

/**
 * Wraps a group of routes and enforces:
 * 1. User must be authenticated (valid session)
 * 2. User's profile.role must match allowedRole
 *
 * While auth state is loading, renders a full-page spinner so we
 * never flash the wrong content.
 */
export function ProtectedRoute({ allowedRole }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  // Show spinner while session is being restored
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-base">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-body-md text-neutral-500 dark:text-slate-400">Loading…</p>
        </div>
      </div>
    );
  }

  // Not logged in at all
  if (!user) {
    const loginPath = allowedRole === 'librarian' ? '/librarian/login' : '/login';
    return <Navigate to={loginPath} state={{ from: location }} replace />;
  }

  // Logged in but profile not yet loaded — wait a tick
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-dark-base">
        <div className="w-10 h-10 border-4 border-primary-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Wrong role
  if (profile.role !== allowedRole) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
