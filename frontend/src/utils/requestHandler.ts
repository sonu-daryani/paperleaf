import axios, { AxiosError } from 'axios';
import type { AxiosInstance, AxiosRequestConfig, AxiosResponse } from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || (import.meta.env.PROD ? '' : 'http://localhost:8001');

export interface ApiError {
  detail?: string;
  message?: string;
  status?: number;
  /** Raw response body when server returns 4xx/5xx (e.g. for structured detail like insufficient_stock). */
  responseData?: unknown;
}

const ACCESS_TOKEN_KEY = 'paperleaf_access_token';

/**
 * Centralized request handler using axios
 * Handles all API requests with automatic error handling
 */
class RequestHandler {
  private axiosInstance: AxiosInstance;
  private accessToken: string | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(ACCESS_TOKEN_KEY);
      if (stored) this.accessToken = stored;
    }
    this.axiosInstance = axios.create({
      baseURL: API_BASE_URL,
      withCredentials: true, // Include cookies in requests
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.accessToken) {
          config.headers.Authorization = `Bearer ${this.accessToken}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(this.handleError(error));
      }
    );

    // Response interceptor
    this.axiosInstance.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };
        
        // Handle 401 Unauthorized - only refresh if we have a stored token that may have expired.
        // If there is no access token at all the user is simply unauthenticated; let the caller
        // (RootPage / PrivateRoute) decide whether to attempt a cookie-based refresh.
        if (error.response?.status === 401 && !originalRequest._retry && this.accessToken !== null) {
          const errorData = error.response.data as { detail?: string; message?: string; error?: { message?: string } };
          const errorMessage = errorData?.error?.message ?? errorData?.detail ?? errorData?.message ?? '';
          const tokenExpiredHeader = error.response.headers['x-token-expired'];
          
          // Check if this is a token expiration error (not invalid login, missing token, etc.)
          const isTokenExpiredError = 
            tokenExpiredHeader === 'true' ||
            errorMessage.toLowerCase().includes('token expired') ||
            (errorMessage.toLowerCase().includes('could not validate credentials') && 
             !errorMessage.toLowerCase().includes('incorrect') && 
             !errorMessage.toLowerCase().includes('password') &&
             !originalRequest.url?.includes('/auth/login'));
          
          // Only refresh if it's a token expiration error
          if (isTokenExpiredError) {
            originalRequest._retry = true;
            
            try {
              // Try to refresh token
              await this.axiosInstance.post('/api/v1/auth/refresh');
              // Retry original request
              if (originalRequest) {
                return this.axiosInstance.request(originalRequest);
              }
            } catch (refreshError) {
              // Refresh failed - clear stale token and let the caller handle navigation
              this.clearAccessToken();
              return Promise.reject(this.handleError(refreshError));
            }
          }
        }
        return Promise.reject(this.handleError(error));
      }
    );
  }

  private handleError(error: unknown): ApiError {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      const response = axiosError.response;

      if (response) {
        const errorData = response.data as {
          detail?: string | { message?: string; code?: string };
          message?: string;
          error?: { message?: string; details?: unknown };
        };
        let msg: string;
        if (typeof errorData.detail === 'object' && errorData.detail && 'message' in errorData.detail) {
          msg = (errorData.detail as { message?: string }).message ?? axiosError.message;
        } else {
          msg =
            errorData.error?.message ??
            (typeof errorData.detail === 'string' ? errorData.detail : null) ??
            errorData.message ??
            axiosError.message;
        }
        return {
          detail: msg,
          message: msg,
          status: response.status,
          responseData: response.data,
        };
      } else if (axiosError.request) {
        // Request made but no response
        return {
          detail: 'Network error: No response from server',
          message: 'Network error: No response from server',
        };
      }
    }

    // Unknown error
    return {
      detail: error instanceof Error ? error.message : 'An unknown error occurred',
      message: error instanceof Error ? error.message : 'An unknown error occurred',
    };
  }

  /** Set access token so it is sent in Authorization header (e.g. after login). Persists to localStorage for refresh. */
  setAccessToken(token: string | null): void {
    this.accessToken = token;
    if (typeof window !== 'undefined') {
      if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token);
      else localStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  }

  /** Clear access token (e.g. on logout). */
  clearAccessToken(): void {
    this.accessToken = null;
    if (typeof window !== 'undefined') localStorage.removeItem(ACCESS_TOKEN_KEY);
  }

  /**
   * Generic request method
   */
  async request<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    try {
      const response = await this.axiosInstance.request<T>(config);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * GET request
   */
  async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: 'GET', url });
  }

  /**
   * POST request
   */
  async post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: 'POST', url, data });
  }

  /**
   * PUT request
   */
  async put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: 'PUT', url, data });
  }

  /**
   * PATCH request
   */
  async patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: 'PATCH', url, data });
  }

  /**
   * DELETE request
   */
  async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: 'DELETE', url });
  }

  /**
   * POST FormData request (multipart/form-data). Omit Content-Type so axios sets it with boundary.
   */
  async postFormData<T = unknown>(url: string, formData: FormData, config?: AxiosRequestConfig): Promise<T> {
    return this.request<T>({
      ...config,
      method: 'POST',
      url,
      data: formData,
      headers: {
        ...config?.headers,
        'Content-Type': undefined,
      } as unknown as Record<string, string>,
    });
  }

  /**
   * POST URL-encoded form data
   */
  async postFormUrlEncoded<T = unknown>(url: string, data: Record<string, string>, config?: AxiosRequestConfig): Promise<T> {
    const formData = new URLSearchParams();
    Object.entries(data).forEach(([key, value]) => {
      formData.append(key, value);
    });

    return this.request<T>({
      ...config,
      method: 'POST',
      url,
      data: formData,
      headers: {
        ...config?.headers,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
  }
}

// Export singleton instance
export const requestHandler = new RequestHandler();

// Export axios instance for advanced usage
export const axiosInstance = requestHandler['axiosInstance'];
