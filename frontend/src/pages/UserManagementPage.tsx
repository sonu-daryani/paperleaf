import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PermissionGuard } from '../components/PermissionGuard';
import { USER_PERMISSIONS, ROLE_PERMISSIONS, PERMISSION_PERMISSIONS } from '../utils/permissions';
import { usePermission } from '../hooks/usePermissions';
import { UsersTab, RolesTab, PermissionsTab } from '../features/user-management/components';
import { rolesApi } from '../services/rolesApi';
import { permissionsApi } from '../services/permissionsApi';
import {
  USER_MANAGEMENT_TABS,
  parseUserManagementParams,
  userManagementUrl,
  type UserManagementTabId,
} from '../utils/userManagementNavigation';
import type { Role, Permission } from '../services/usersApi';
import type { RootState } from '../app/store';
import { PageHeader } from '../components/page-layout';

export const UserManagementPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [rolesLoaded, setRolesLoaded] = useState(false);
  const [permissionsLoaded, setPermissionsLoaded] = useState(false);

  const hasUserRead = usePermission(USER_PERMISSIONS.READ);
  const hasRoleRead = usePermission(ROLE_PERMISSIONS.READ);
  const hasPermissionRead = usePermission(PERMISSION_PERMISSIONS.READ);

  const permMap: Record<UserManagementTabId, boolean> = {
    users: hasUserRead,
    roles: hasRoleRead,
    permissions: hasPermissionRead,
  };

  const availableTabs = useMemo(
    () => USER_MANAGEMENT_TABS.filter((t) => permMap[t.id]),
    [hasUserRead, hasRoleRead, hasPermissionRead]
  );

  const tabFromUrl = parseUserManagementParams(searchParams);
  const currentTabId: UserManagementTabId =
    availableTabs.find((t) => t.id === tabFromUrl)?.id ?? availableTabs[0]?.id ?? 'users';

  const currentTabMeta = USER_MANAGEMENT_TABS.find((t) => t.id === currentTabId);

  useEffect(() => {
    if (availableTabs.length === 0) return;
    if (!availableTabs.some((t) => t.id === tabFromUrl)) {
      navigate(userManagementUrl(availableTabs[0].id), { replace: true });
    }
  }, [availableTabs, tabFromUrl, navigate]);

  useEffect(() => {
    if (!isAuthenticated || !user || !hasUserRead || currentTabId !== 'users' || rolesLoaded) return;
    let cancelled = false;
    rolesApi
      .getRoles(false)
      .then((rolesData) => {
        if (!cancelled) {
          setRoles(Array.isArray(rolesData) ? rolesData : (rolesData as { items?: Role[] })?.items ?? []);
          setRolesLoaded(true);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Failed to load roles:', error);
          setRoles([]);
          setRolesLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, hasUserRead, currentTabId, rolesLoaded]);

  const needPermissions =
    (currentTabId === 'roles' && hasRoleRead) || (currentTabId === 'permissions' && hasPermissionRead);

  useEffect(() => {
    if (!isAuthenticated || !user || !needPermissions || permissionsLoaded) return;
    let cancelled = false;
    permissionsApi
      .getPermissions()
      .then((permissionsData) => {
        if (!cancelled) {
          setPermissions(
            Array.isArray(permissionsData)
              ? permissionsData
              : (permissionsData as { items?: Permission[] })?.items ?? []
          );
          setPermissionsLoaded(true);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.error('Failed to load permissions:', error);
          setPermissions([]);
          setPermissionsLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user, needPermissions, permissionsLoaded]);

  return (
    <PermissionGuard
      anyPermission={[USER_PERMISSIONS.READ, ROLE_PERMISSIONS.READ, PERMISSION_PERMISSIONS.READ]}
      redirectToAccessDenied
    >
      <div className="container mx-auto py-6 px-4">
        <PageHeader
          className="mb-6"
          title={currentTabMeta?.label ?? 'User Management'}
          subtitle="Manage users, roles, and permissions."
        />

        {currentTabId === 'users' && hasUserRead && (
          <PermissionGuard permission={USER_PERMISSIONS.READ}>
            <UsersTab roles={roles} />
          </PermissionGuard>
        )}
        {currentTabId === 'roles' && hasRoleRead && (
          <PermissionGuard permission={ROLE_PERMISSIONS.READ}>
            <RolesTab permissions={permissions} />
          </PermissionGuard>
        )}
        {currentTabId === 'permissions' && hasPermissionRead && (
          <PermissionGuard permission={PERMISSION_PERMISSIONS.READ}>
            <PermissionsTab />
          </PermissionGuard>
        )}
      </div>
    </PermissionGuard>
  );
};
