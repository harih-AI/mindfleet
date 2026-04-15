import * as dotenv from 'dotenv';
dotenv.config();

export const config = {
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? 'development',
  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
  },
  auth: {
    jwtSecret: process.env.JWT_SECRET ?? '',
  },
  app: {
    consoleOrigin: process.env.CONSOLE_ORIGIN ?? 'http://localhost:3001',
    openaiApiKey: process.env.OPENAI_API_KEY ?? '',
  },
};

/**
 * Validate that all required environment variables are present.
 * Throws on startup if any are missing in production.
 */
export function validateEnv(): void {
  const required: { key: string; value: string }[] = [
    { key: 'SUPABASE_URL', value: config.supabase.url },
    { key: 'SUPABASE_SERVICE_ROLE_KEY', value: config.supabase.serviceRoleKey },
    { key: 'JWT_SECRET', value: config.auth.jwtSecret },
  ];

  const missing = required.filter(v => !v.value).map(v => v.key);

  if (missing.length > 0) {
    if (config.nodeEnv === 'production') {
      throw new Error(
        `[STARTUP FAILURE] Missing required environment variables: ${missing.join(', ')}. ` +
        'Set these in your Render dashboard env vars.'
      );
    } else {
      console.warn(
        `[ENV WARNING] Missing environment variables: ${missing.join(', ')}. ` +
        'Running in development mode with fallbacks.'
      );
    }
  }
}
