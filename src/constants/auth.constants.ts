/**
 * Auth-related constants and configuration.
 * Centralizing the secret ensures consistency between JWT signing (AuthService)
 * and JWT verification (Middleware).
 * 
 * JWT_SECRET must be set in environment variables. In production, startup will
 * fail (via validateEnv) if this is missing. In development, an empty string
 * causes jwt.verify to throw — never silently accepts forged tokens.
 */
import { config } from '../config/env';

export const AUTH_CONFIG = {
    JWT_SECRET: config.auth.jwtSecret,
    JWT_EXPIRES_IN: '24h' as const,
};
