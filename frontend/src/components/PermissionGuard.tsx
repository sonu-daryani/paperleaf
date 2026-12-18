import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { usePermission, useAnyPermission, useAllPermissions, useRole, useAnyRole } from '../hooks/usePermissions';
import { ROUTES } from '../utils/paths';
import type { RootState } from '../app/store';

interface PermissionGuardProps {
  children: ReactNode;
  permission?: string;
  anyPermission?: string[];
  allPermissions?: string[];
  role?: string;
  anyRole?: string[];
  fallback?: ReactNode;
  showError?: boolean;
  redirectToAccessDenied?: boolean; // If true, redirects to access denied page instead of showing fallback
}

/**
 * Component to conditionally render children based on permissions or roles
 * 
 * @example
 * // Single permission
 * <PermissionGuard permission="user.create">
 *   <button>Create User</button>
 * </PermissionGuard>
 * 
 * @example
 * // Any of multiple permissions
 * <PermissionGuard anyPermission={["user.create", "user.update"]}>
 *   <button>Edit User</button>
 * </PermissionGuard>
 * 
 * @example
 * // All permissions required
 * <PermissionGuard allPermissions={["user.read", "user.update"]}>
 *   <button>Update User</button>
 * </PermissionGuard>
 * 
 * @example
 * // Role-based
 * <PermissionGuard role="superadmin">
 *   <AdminPanel />
 * </PermissionGuard>
 */
export const PermissionGuard = ({
  children,
  permission,
  anyPermission,
  allPermissions,
  role,
  anyRole,
  fallback = null,
  showError = false,
  redirectToAccessDenied = false,
}: PermissionGuardProps) => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [hasRedirected, setHasRedirected] = useState(false);
  
  const hasPermission = usePermission(permission || '');
  const hasAnyPermission = useAnyPermission(anyPermission || []);
  const hasAllPermissions = useAllPermissions(allPermissions || []);
  const hasRole = useRole(role || '');
  const hasAnyRole = useAnyRole(anyRole || []);

  // Check permissions/roles
  let hasAccess = false;

  if (permission) {
    hasAccess = hasPermission;
  } else if (anyPermission && anyPermission.length > 0) {
    hasAccess = hasAnyPermission;
  } else if (allPermissions && allPermissions.length > 0) {
    hasAccess = hasAllPermissions;
  } else if (role) {
    hasAccess = hasRole;
  } else if (anyRole && anyRole.length > 0) {
    hasAccess = hasAnyRole;
  } else {
    // No permission/role check specified, allow access
    hasAccess = true;
  }

  // Handle redirect in useEffect - only redirect once user data is loaded
  useEffect(() => {
    // Only redirect if user is authenticated and user data is loaded
    // This prevents redirecting before we know the actual permissions
    if (isAuthenticated && user && !hasAccess && redirectToAccessDenied && !hasRedirected) {
      setHasRedirected(true);
      navigate(ROUTES.ACCESS_DENIED, { replace: true });
    }
  }, [isAuthenticated, user, hasAccess, redirectToAccessDenied, navigate, hasRedirected]);

  // If we're waiting for user data and redirecting, show nothing
  if (redirectToAccessDenied && isAuthenticated && !user) {
    return null; // Wait for user data to load
  }

  // If redirecting, return null immediately to prevent rendering
  if (redirectToAccessDenied && !hasAccess && isAuthenticated && user) {
    return null;
  }

  if (!hasAccess) {
    // Show error message if specified
    if (showError) {
      return (
        <div className="alert alert-warning" role="alert">
          You don't have permission to view this content.
        </div>
      );
    }
    
    // Return fallback or null
    return <>{fallback}</>;
  }

  return <>{children}</>;
};
