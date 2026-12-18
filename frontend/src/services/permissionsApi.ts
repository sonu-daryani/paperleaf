/**
 * Permission Management API Service
 * Handles all permission-related API calls
 */
import { requestHandler } from '../utils/requestHandler';
import type { Permission } from './usersApi';

export interface CreatePermissionRequest {
  name: string;
  description?: string;
  resource?: string;
  action?: string;
}

export interface UpdatePermissionRequest {
  name?: string;
  description?: string;
  resource?: string;
  action?: string;
}

export interface ResourceActionResponse {
  resource: string;
  actions: string[];
}

export interface PermissionsPaginatedResponse {
  items: Permission[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

/**
 * Get permissions with pagination (server-side).
 */
export const getPermissionsPaginated = async (
  page: number = 1,
  limit: number = 20
): Promise<PermissionsPaginatedResponse> => {
  return requestHandler.get<PermissionsPaginatedResponse>(
    `/api/v1/permissions?page=${page}&limit=${limit}`
  );
};

/**
 * Get all permissions (fetches first page only; use getPermissionsPaginated for paged data).
 * @deprecated Prefer getPermissionsPaginated for table; use getPermissionsPaginated(1, 100) for dropdowns if needed.
 */
export const getPermissions = async (): Promise<Permission[]> => {
  const res = await getPermissionsPaginated(1, 100);
  return res.items ?? [];
};

/**
 * Get permission by ID
 */
export const getPermissionById = async (permissionId: string): Promise<Permission> => {
  return requestHandler.get<Permission>(`/api/v1/permissions/${encodeURIComponent(permissionId)}`);
};

/**
 * Create a new permission
 */
export const createPermission = async (permissionData: CreatePermissionRequest): Promise<Permission> => {
  return requestHandler.post<Permission>('/api/v1/permissions', permissionData);
};

/**
 * Update a permission
 */
export const updatePermission = async (permissionId: string, permissionData: UpdatePermissionRequest): Promise<Permission> => {
  return requestHandler.put<Permission>(`/api/v1/permissions/${encodeURIComponent(permissionId)}`, permissionData);
};

/**
 * Delete a permission
 */
export const deletePermission = async (permissionId: string): Promise<void> => {
  return requestHandler.delete<void>(`/api/v1/permissions/${encodeURIComponent(permissionId)}`);
};

/**
 * Get all resources with their available actions
 */
export const getResourcesWithActions = async (): Promise<ResourceActionResponse[]> => {
  return requestHandler.get<ResourceActionResponse[]>('/api/v1/permissions/resources');
};

// Export API object for convenience
export const permissionsApi = {
  getPermissions,
  getPermissionsPaginated,
  getPermissionById,
  createPermission,
  updatePermission,
  deletePermission,
  getResourcesWithActions,
};
