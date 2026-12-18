export const USER_MANAGEMENT_TABS = [
  { id: 'users', label: 'Users', icon: 'ti-users' },
  { id: 'roles', label: 'Roles', icon: 'ti-shield' },
  { id: 'permissions', label: 'Permissions', icon: 'ti-key' },
] as const;

export type UserManagementTabId = (typeof USER_MANAGEMENT_TABS)[number]['id'];
