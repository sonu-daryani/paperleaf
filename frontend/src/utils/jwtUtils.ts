/**
 * JWT utility functions for token expiration checking
 */

/**
 * Decode JWT token without verification (client-side only)
 * Note: This doesn't verify the signature, just decodes the payload
 */
export function decodeJWT(token: string): { exp?: number; [key: string]: unknown } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payload = parts[1];
    const decoded = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decoded);
  } catch (error) {
    return null;
  }
}

/**
 * Check if JWT token is expired
 */
export function isTokenExpired(token: string): boolean {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) {
    return true; // If we can't decode or no exp, consider it expired
  }

  const expirationTime = decoded.exp * 1000; // Convert to milliseconds
  const currentTime = Date.now();
  
  // Add 60 second buffer to refresh before actual expiration
  const bufferTime = 60 * 1000; // 60 seconds
  
  return currentTime >= (expirationTime - bufferTime);
}

/**
 * Get token from cookie (if accessible) or return null
 * Note: HTTP-only cookies cannot be read from JavaScript
 * This function is for cases where token might be in a readable cookie
 */
export function getTokenFromCookie(): string | null {
  if (typeof document === 'undefined') {
    return null;
  }

  // Try to get access_token from cookies (only works if not HTTP-only)
  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split('=');
    if (name === 'access_token') {
      return decodeURIComponent(value);
    }
  }

  return null;
}

/**
 * Check if token is expired by attempting to decode from cookie
 * Returns true if expired or if token cannot be read (HTTP-only)
 */
export function isAccessTokenExpired(): boolean {
  const token = getTokenFromCookie();
  
  // If token is HTTP-only (not readable), we can't check expiration
  // In this case, we'll rely on the backend error response
  if (!token) {
    return false; // Can't determine, let backend decide
  }

  return isTokenExpired(token);
}
