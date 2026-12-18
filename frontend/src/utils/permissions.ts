/**
 * Permission constants matching backend module structure
 * Format: {module}:{action}
 * 
 * Actions:
 * - read: View/list resources
 * - write: Create/update resources
 * - delete: Delete resources
 * - create: Create resources (specific)
 * - update: Update resources (specific)
 * - manage_roles: Manage user roles
 * - manage_permissions: Manage role permissions
 */

// Zone Permissions
export const ZONE_PERMISSIONS = {
  READ: 'zone:read',
  WRITE: 'zone:write',
  DELETE: 'zone:delete',
} as const;

// Subcentre Permissions
export const SUBCENTRE_PERMISSIONS = {
  READ: 'subcentre:read',
  WRITE: 'subcentre:write',
  DELETE: 'subcentre:delete',
} as const;

// Branch Permissions
export const BRANCH_PERMISSIONS = {
  READ: 'branch:read',
  WRITE: 'branch:write',
  DELETE: 'branch:delete',
} as const;

// Vendor Permissions (HQ only – 3rd party vendors for requisitions)
export const VENDOR_PERMISSIONS = {
  READ: 'vendor:read',
  WRITE: 'vendor:write',
  DELETE: 'vendor:delete',
} as const;

// Country Permissions
export const COUNTRY_PERMISSIONS = {
  READ: 'country:read',
  WRITE: 'country:write',
  DELETE: 'country:delete',
} as const;

// State Permissions
export const STATE_PERMISSIONS = {
  READ: 'state:read',
  WRITE: 'state:write',
  DELETE: 'state:delete',
} as const;

// District Permissions
export const DISTRICT_PERMISSIONS = {
  READ: 'district:read',
  WRITE: 'district:write',
  DELETE: 'district:delete',
} as const;

// Postal Code Permissions
export const POSTALCODE_PERMISSIONS = {
  READ: 'postalcode:read',
  WRITE: 'postalcode:write',
  DELETE: 'postalcode:delete',
} as const;

// Category Permissions
export const CATEGORY_PERMISSIONS = {
  READ: 'category:read',
  WRITE: 'category:write',
  DELETE: 'category:delete',
} as const;

// Product Permissions
export const PRODUCT_PERMISSIONS = {
  READ: 'product:read',
  WRITE: 'product:write',
  DELETE: 'product:delete',
} as const;

// User Permissions
export const USER_PERMISSIONS = {
  READ: 'user:read',
  CREATE: 'user:create',
  MANAGE_ROLES: 'user:manage_roles',
  DELETE: 'user:delete',
} as const;

// Role Permissions
export const ROLE_PERMISSIONS = {
  READ: 'role:read',
  CREATE: 'role:create',
  UPDATE: 'role:update',
  MANAGE_PERMISSIONS: 'role:manage_permissions',
  DELETE: 'role:delete',
} as const;

// Permission Permissions
export const PERMISSION_PERMISSIONS = {
  READ: 'permission:read',
  CREATE: 'permission:create',
  UPDATE: 'permission:update',
  DELETE: 'permission:delete',
} as const;

// Requisition (Transactions)
export const REQUISITION_PERMISSIONS = {
  READ: 'requisition:read',
  CREATE: 'requisition:create',
  WRITE: 'requisition:write',
  MANAGE: 'requisition:manage',
} as const;

// Order Ledger
export const ORDER_LEDGER_PERMISSIONS = {
  READ: 'order_ledger:read',
} as const;

// Payment Ledger
export const PAYMENT_LEDGER_PERMISSIONS = {
  READ: 'payment_ledger:read',
  WRITE: 'payment_ledger:write',
  UPDATE: 'payment_ledger:update',
} as const;

// Stock Return (branch/subcentre create request with items; recipient acknowledges)
export const STOCK_RETURN_PERMISSIONS = {
  READ: 'stock_return:read',
  WRITE: 'stock_return:write',
} as const;

// Helper function to check if user has any directory permission
export const hasAnyDirectoryPermission = (permissions: string[]): boolean => {
  const directoryPerms = [
    ZONE_PERMISSIONS.READ,
    SUBCENTRE_PERMISSIONS.READ,
    BRANCH_PERMISSIONS.READ,
  ];
  return directoryPerms.some(perm => permissions.includes(perm));
};

// Helper function to check if user has any location permission
export const hasAnyLocationPermission = (permissions: string[]): boolean => {
  const locationPerms = [
    COUNTRY_PERMISSIONS.READ,
    STATE_PERMISSIONS.READ,
    DISTRICT_PERMISSIONS.READ,
    POSTALCODE_PERMISSIONS.READ,
  ];
  return locationPerms.some(perm => permissions.includes(perm));
};
