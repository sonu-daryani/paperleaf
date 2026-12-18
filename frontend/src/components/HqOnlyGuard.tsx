import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ROUTES } from '../utils/paths';
import type { RootState } from '../app/store';
import { isHqUserProfile } from '../utils/userEntity';

interface HqOnlyGuardProps {
  children: ReactNode;
}

/**
 * Renders children only for HQ users (no branch, no subcentre).
 * Otherwise redirects to access denied.
 */
export const HqOnlyGuard = ({ children }: HqOnlyGuardProps) => {
  const { user } = useSelector((state: RootState) => state.auth);
  const isHq = isHqUserProfile(user as Parameters<typeof isHqUserProfile>[0]);

  if (!user) {
    return null;
  }
  if (!isHq) {
    return <Navigate to={ROUTES.ACCESS_DENIED} replace />;
  }
  return <>{children}</>;
};
