import { useSelector } from 'react-redux';
import type { RootState } from '../app/store';

/**
 * Hook to check if user has a specific permission
 */
export const usePermission = (permissionName: string): boolean => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles) {
    return false;
  }

  // Check all roles for the permission
  return user.roles.some((role) =>
    role.permissions?.some((perm) => perm.name === permissionName)
  );
};

/**
 * Hook to check if user has any of the specified permissions
 */
export const useAnyPermission = (permissionNames: string[]): boolean => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles || permissionNames.length === 0) {
    return false;
  }

  const userPermissions = new Set<string>();
  user.roles.forEach((role) => {
    role.permissions?.forEach((perm) => {
      userPermissions.add(perm.name);
    });
  });

  return permissionNames.some((perm) => userPermissions.has(perm));
};

/**
 * Hook to check if user has all of the specified permissions
 */
export const useAllPermissions = (permissionNames: string[]): boolean => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles || permissionNames.length === 0) {
    return false;
  }

  const userPermissions = new Set<string>();
  user.roles.forEach((role) => {
    role.permissions?.forEach((perm) => {
      userPermissions.add(perm.name);
    });
  });

  return permissionNames.every((perm) => userPermissions.has(perm));
};

/**
 * Hook to check if user has a specific role
 */
export const useRole = (roleName: string): boolean => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles) {
    return false;
  }

  return user.roles.some((role) => role.name === roleName);
};

/**
 * Hook to check if user has any of the specified roles
 */
export const useAnyRole = (roleNames: string[]): boolean => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles || roleNames.length === 0) {
    return false;
  }

  const userRoleNames = user.roles.map((role) => role.name);
  return roleNames.some((role) => userRoleNames.includes(role));
};

/**
 * Hook to get all user permissions
 */
export const useUserPermissions = (): string[] => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles) {
    return [];
  }

  const permissions = new Set<string>();
  user.roles.forEach((role) => {
    role.permissions?.forEach((perm) => {
      permissions.add(perm.name);
    });
  });

  return Array.from(permissions);
};

/**
 * Hook to get all user roles
 */
export const useUserRoles = (): string[] => {
  const { user } = useSelector((state: RootState) => state.auth);

  if (!user || !user.roles) {
    return [];
  }

  return user.roles.map((role) => role.name);
};
