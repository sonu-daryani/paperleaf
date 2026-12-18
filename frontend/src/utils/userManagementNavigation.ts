import { ROUTES } from './paths';
import type { UserManagementTabId } from './userManagementTabs';

export { USER_MANAGEMENT_TABS, type UserManagementTabId } from './userManagementTabs';

export function parseUserManagementParams(searchParams: URLSearchParams): UserManagementTabId {
  const tab = searchParams.get('tab') || 'users';
  if (tab === 'roles' || tab === 'permissions') return tab;
  return 'users';
}

export function userManagementUrl(tab: UserManagementTabId): string {
  return `${ROUTES.USER_MANAGEMENT}?tab=${tab}`;
}
