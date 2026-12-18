/**
 * Hook to handle API errors consistently
 * Redirects to access denied page for 403 errors
 */
import { useNavigate } from 'react-router-dom';
import { useCallback } from 'react';
import type { ApiError } from '../utils/requestHandler';
import { ROUTES } from '../utils/paths';

export const useApiErrorHandler = () => {
  const navigate = useNavigate();

  const handleError = useCallback((error: unknown): string | null => {
    const apiError = error as ApiError;
    
    // Check if it's a 403 Forbidden error (access denied)
    if (apiError.status === 403) {
      navigate(ROUTES.ACCESS_DENIED, { replace: true });
      return null; // Return null to indicate redirect happened
    }
    
    // Return error message for other errors
    return error instanceof Error ? error.message : 'An error occurred';
  }, [navigate]);

  return { handleError };
};
