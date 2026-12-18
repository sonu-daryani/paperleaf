/**
 * Role Management API Service
 * Handles all role-related API calls
 */
import { capPageSize } from '../constants/api';
import { requestHandler } from '../utils/requestHandler';
import type { Role } from './usersApi';

export interface CreateRoleRequest {
  name: string;
  description?: string;
  permission_names?: string[];
}

export interface UpdateRoleRequest {
  name?: string;
  description?: string;
}

export interface RolesPaginatedResponse {
  items: Role[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
}

/**
 * Get roles with pagination (server-side).
 */
export const getRolesPaginated = async (
  page: number = 1,
  limit: number = 20,
  include_permissions: boolean = true
): Promise<RolesPaginatedResponse> => {
  return requestHandler.get<RolesPaginatedResponse>(
    `/api/v1/roles/?page=${page}&limit=${capPageSize(limit)}&include_permissions=${include_permissions}`
  );
};

/**
 * Get all roles (fetches first page only; use getRolesPaginated for paged table).
 * @deprecated Prefer getRolesPaginated for table; use getRolesPaginated(1, 100) for dropdowns if needed.
 */
export const getRoles = async (include_permissions: boolean = true): Promise<Role[]> => {
  const res = await getRolesPaginated(1, 100, include_permissions);
  return res.items ?? [];
};

/**
 * Get role by ID
 */
export const getRoleById = async (roleId: string): Promise<Role> => {
  return requestHandler.get<Role>(`/api/v1/roles/${encodeURIComponent(roleId)}`);
};

/**
 * Create a new role
 */
export const createRole = async (roleData: CreateRoleRequest): Promise<Role> => {
  return requestHandler.post<Role>('/api/v1/roles/', roleData);
};

/**
 * Update a role
 */
export const updateRole = async (roleId: string, roleData: UpdateRoleRequest): Promise<Role> => {
  return requestHandler.put<Role>(`/api/v1/roles/${encodeURIComponent(roleId)}`, roleData);
};

/**
 * Assign permissions to a role
 */
export const assignRolePermissions = async (roleId: string, permissionNames: string[]): Promise<Role> => {
  return requestHandler.put<Role>(`/api/v1/roles/${encodeURIComponent(roleId)}/permissions`, permissionNames);
};

/**
 * Remove permissions from a role
 */
export const removeRolePermissions = async (roleId: string, permissionNames: string[]): Promise<Role> => {
  return requestHandler.delete<Role>(`/api/v1/roles/${encodeURIComponent(roleId)}/permissions`, { data: permissionNames });
};

/**
 * Delete a role
 */
export const deleteRole = async (roleId: string): Promise<void> => {
  return requestHandler.delete<void>(`/api/v1/roles/${encodeURIComponent(roleId)}`);
};

// Export API object for convenience
export const rolesApi = {
  getRoles,
  getRolesPaginated,
  getRoleById,
  createRole,
  updateRole,
  assignRolePermissions,
  removeRolePermissions,
  deleteRole,
};
