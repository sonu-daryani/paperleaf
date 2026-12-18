/**
 * User Management API Service
 * Handles all user-related API calls
 */
import { capPageSize } from '../constants/api';
import type { UserLocationContext } from './authApi';
import { requestHandler } from '../utils/requestHandler';

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  total_pages: number;
  page_size: number;
  skip?: number;
  take?: number;
}

export interface User {
  id: string;
  email: string;
  roles?: Role[];
  /** Entity context: 'hq' | 'branch' | 'subcentre' | 'multi' */
  entityType?: string;
  /** Internal PK (API); primary / first assignment */
  branchId?: number | null;
  subcentreId?: number | null;
  branchIds?: number[] | null;
  subcentreIds?: number[] | null;
  /** Public UUIDs — same as directory Branch/SubCentre `id` for dropdowns */
  branchPublicId?: string | null;
  subcentrePublicId?: string | null;
  branchPublicIds?: string[] | null;
  subcentrePublicIds?: string[] | null;
  /** Hierarchy labels when branch/sub_centre relationships are loaded (list/detail API). */
  locationContext?: UserLocationContext | null;
}

export interface Role {
  id: string;
  name: string;
  description?: string;
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  name: string;
  description?: string;
  resource?: string;
  action?: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  role_names?: string[];
  /** One or more branches (PK or public UUID) */
  branchIds?: (number | string)[] | null;
  /** One or more subcentres (PK or public UUID) */
  subcentreIds?: (number | string)[] | null;
  /** Deprecated: single branch */
  branchId?: number | string | null;
  /** Deprecated: single subcentre */
  subcentreId?: number | string | null;
}

export interface UpdateUserRequest {
  firstName?: string | null;
  lastName?: string | null;
  /** Replace branch assignments */
  branchIds?: (number | string)[] | null;
  /** Replace subcentre assignments */
  subcentreIds?: (number | string)[] | null;
  branchId?: number | string | null;
  subcentreId?: number | string | null;
}

export interface AssignRolesRequest {
  role_names: string[];
}

type UserIdentifier = string | number;

/**
 * Get all users
 */
export const getUsers = async (
  page: number = 1,
  limit: number = 20,
  include_roles: boolean = true
): Promise<User[] | PaginatedResponse<User>> => {
  const params = new URLSearchParams();
  params.append('page', page.toString());
  params.append('limit', capPageSize(limit).toString());
  params.append('include_roles', include_roles.toString());
  return requestHandler.get<User[] | PaginatedResponse<User>>(`/api/v1/users/?${params.toString()}`);
};

/**
 * Get user by ID
 */
export const getUserById = async (userId: UserIdentifier): Promise<User> => {
  return requestHandler.get<User>(`/api/v1/users/${userId}`);
};

/**
 * Create a new user (optionally assigned to branch or subcentre)
 */
export const createUser = async (userData: CreateUserRequest): Promise<User> => {
  return requestHandler.post<User>('/api/v1/users/', userData);
};

/**
 * Update user (name and/or entity assignment: branch, subcentre, or HQ)
 */
export const updateUser = async (userId: UserIdentifier, data: UpdateUserRequest): Promise<User> => {
  return requestHandler.put<User>(`/api/v1/users/${userId}`, data);
};

/**
 * Assign roles to a user
 */
export const assignUserRoles = async (userId: UserIdentifier, roleNames: string[]): Promise<User> => {
  return requestHandler.put<User>(`/api/v1/users/${userId}/roles`, roleNames);
};

/**
 * Remove roles from a user
 */
export const removeUserRoles = async (userId: UserIdentifier, roleNames: string[]): Promise<User> => {
  return requestHandler.delete<User>(`/api/v1/users/${userId}/roles`, { data: roleNames });
};

/**
 * Delete a user
 */
export const deleteUser = async (userId: UserIdentifier): Promise<void> => {
  return requestHandler.delete<void>(`/api/v1/users/${userId}`);
};

// Export API object for convenience
export const usersApi = {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  assignUserRoles,
  removeUserRoles,
  deleteUser,
};
