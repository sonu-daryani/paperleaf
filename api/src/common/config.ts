const env = process.env;

export const config = {
  secretKey: env.SECRET_KEY || 'dev-only-secret-change-me',
  accessTokenMinutes: Number(env.ACCESS_TOKEN_EXPIRE_MINUTES || 4320),
  refreshTokenDays: Number(env.REFRESH_TOKEN_EXPIRE_DAYS || 7),
  isProduction: (env.ENVIRONMENT || env.NODE_ENV || '').toLowerCase() === 'production',
  cookieSameSite: (env.COOKIE_SAMESITE || 'none') as 'none' | 'lax' | 'strict',
  cookieDomain: env.COOKIE_DOMAIN || undefined,
  corsOrigins: (env.CORS_ORIGINS || 'http://localhost:3000,http://localhost:5173').split(',').map((s) => s.trim()),
  apiBaseUrl: (env.API_BASE_URL || '').replace(/\/$/, ''),
  maxUploadBytes: 5 * 1024 * 1024,
};
