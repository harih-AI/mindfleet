/// <reference types="node" />
import { buildApp } from './app';
import { config, validateEnv } from '../config/env';

async function start(): Promise<void> {
  // FIX-1: Validate required env vars before starting — fails fast in production
  validateEnv();

  const app = await buildApp();

  // FIX-3: Graceful shutdown — handle container stop signals
  const shutdown = async (signal: string) => {
    app.log.info(`Received ${signal}. Starting graceful shutdown...`);
    try {
      await app.close();
      app.log.info('Server closed gracefully.');
      process.exit(0);
    } catch (err) {
      app.log.error({ err }, 'Error during shutdown');
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT',  () => shutdown('SIGINT'));

  await app.listen({ host: config.host, port: config.port });
  app.log.info(`Server running at http://${config.host}:${config.port}`);
}

start().catch((error: unknown) => {
  console.error('[FATAL] Server failed to start:', error);
  process.exit(1);
});
