/**
 * Private Route Component
 * Protects routes that require authentication
 */
import { Navigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { useEffect, useRef, useState } from 'react';
import { setAuthenticated, setUser } from '../features/auth/authSlice';
import { authApi } from '../services/authApi';
import { ROUTES } from '../utils/paths';
import type { RootState, AppDispatch } from '../app/store';

interface PrivateRouteProps {
  children: React.ReactNode;
}

export const PrivateRoute = ({ children }: PrivateRouteProps) => {
  const { isAuthenticated, status } = useSelector((state: RootState) => state.auth);
  const [checking, setChecking] = useState(true);
  const dispatch = useDispatch<AppDispatch>();
  const hasFired = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode double-invoking this effect in development
    if (hasFired.current) return;
    hasFired.current = true;

    const checkAuth = async () => {
      // If already authenticated, skip check
      if (isAuthenticated) {
        setChecking(false);
        return;
      }

      try {
        // Try to get current user (checks cookie)
        const userData = await authApi.getCurrentUser();
        dispatch(setAuthenticated(true));
        dispatch(setUser(userData));
      } catch (error) {
        // Try to refresh token
        try {
          await authApi.refreshToken();
          const userData = await authApi.getCurrentUser();
          dispatch(setAuthenticated(true));
          dispatch(setUser(userData));
        } catch (refreshError) {
          // If refresh fails, user is not authenticated
          dispatch(setAuthenticated(false));
        }
      } finally {
        setChecking(false);
      }
    };

    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (checking || status === 'loading') {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Checking authentication...</p>
        </div>
      </div>
    );
  }

  return isAuthenticated ? <>{children}</> : <Navigate to={ROUTES.SIGN_IN} replace />;
};
