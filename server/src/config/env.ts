const DEV_FALLBACK_SECRET = 'dev-secret-change-in-production';

/** Return the JWT signing secret, enforcing a strong configured secret in production */
export function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (process.env.NODE_ENV === 'production') {
    if (!configured || configured === DEV_FALLBACK_SECRET || configured.length < 16) {
      throw new Error(
        'FATAL: JWT_SECRET must be configured (>= 16 characters and not the dev default) when NODE_ENV=production.'
      );
    }
    return configured;
  }
  return configured || DEV_FALLBACK_SECRET;
}

/** Validate required environment variables on server startup */
export function validateEnv(): void {
  getJwtSecret();
}
