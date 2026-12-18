/**
 * Root Page ("/")
 * Shows login page; redirects to dashboard only when /me returns valid user data.
 */
import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setAuthenticated, setUser } from '../features/auth/authSlice';
import { authApi } from '../services/authApi';
import { ROUTES } from '../utils/paths';
import type { AppDispatch } from '../app/store';
import { LoginPage } from '../features/auth/LoginPage';

export const RootPage = () => {
  const [checking, setChecking] = useState(true);
  const [isValidUser, setIsValidUser] = useState(false);
  const dispatch = useDispatch<AppDispatch>();
  const hasFired = useRef(false);

  useEffect(() => {
    // Guard against React StrictMode double-invoking this effect in development
    if (hasFired.current) return;
    hasFired.current = true;

    const checkAuth = async () => {
      try {
        const userData = await authApi.getCurrentUser();
        dispatch(setAuthenticated(true));
        dispatch(setUser(userData));
        setIsValidUser(true);
      } catch {
        try {
          await authApi.refreshToken();
          const userData = await authApi.getCurrentUser();
          dispatch(setAuthenticated(true));
          dispatch(setUser(userData));
          setIsValidUser(true);
        } catch {
          dispatch(setAuthenticated(false));
          setIsValidUser(false);
        }
      } finally {
        setChecking(false);
      }
    };

    checkAuth();
  }, [dispatch]);

  if (checking) {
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

  if (isValidUser) {
    return <Navigate to={ROUTES.SELECTION} replace />;
  }

  return <LoginPage />;
};
