import { requestHandler } from '../utils/requestHandler';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

/** User's own location hierarchy (branch/subcentre users). Used on create requisition page. */
export interface UserLocationContext {
  countryId?: number | null;
  countryName?: string | null;
  stateId?: number | null;
  stateName?: string | null;
  zoneId?: number | null;
  zoneName?: string | null;
  subcentreId?: number | null;
  subcentreName?: string | null;
  branchId?: number | null;
  branchName?: string | null;
}

export interface UserResponse {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  roles: Array<{
    id: string;
    name: string;
    description: string;
    permissions: Array<{
      id: string;
      name: string;
      description: string;
      resource: string;
      action: string;
    }>;
  }>;
  /** Requisition context: 'branch' | 'subcentre' | 'hq' | 'multi' */
  entityType?: string;
  branchId?: number;
  subcentreId?: number;
  branchIds?: number[];
  subcentreIds?: number[];
  branchPublicId?: string | null;
  subcentrePublicId?: string | null;
  branchPublicIds?: string[] | null;
  subcentrePublicIds?: string[] | null;
  /** Own location hierarchy for branch/subcentre users; used on create requisition page */
  locationContext?: UserLocationContext | null;
}

export const authApi = {
  /**
   * Login user
   * Backend expects: { email: string, password: string }
   * Uses requestHandler - no try/catch needed, errors are handled automatically
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const data = await requestHandler.post<LoginResponse>(
      '/api/v1/auth/login',
      {
        email: credentials.email,
        password: credentials.password,
      }
    );
    requestHandler.setAccessToken(data.access_token);
    return data;
  },

  /**
   * Refresh access token
   * Uses requestHandler - no try/catch needed
   */
  async refreshToken(): Promise<LoginResponse> {
    return requestHandler.post<LoginResponse>('/api/v1/auth/refresh');
  },

  /**
   * Get current user information
   * Uses requestHandler - no try/catch needed
   */
  async getCurrentUser(): Promise<UserResponse> {
    return requestHandler.get<UserResponse>('/api/v1/auth/me');
  },

  /**
   * Logout user
   * Uses requestHandler - no try/catch needed
   */
  async logout(): Promise<void> {
    await requestHandler.post<void>('/api/v1/auth/logout');
    requestHandler.clearAccessToken();
  },

  /**
   * Change user password
   * Uses requestHandler - no try/catch needed
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
    return requestHandler.post<{ message: string }>('/api/v1/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  },
};
