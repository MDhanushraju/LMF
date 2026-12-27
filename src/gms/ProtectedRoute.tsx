import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ROLE_HOME, useAuth } from './AuthContext';
import type { UserRole } from './types';

interface ProtectedRouteProps {
  allowedRoles: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, sessionExpired } = useAuth();
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={sessionExpired ? { sessionExpired: true } : undefined}
      />
    );
  }
  if (!allowedRoles.includes(user.role)) return <Navigate to={ROLE_HOME[user.role]} replace />;
  return <>{children}</>;
}
