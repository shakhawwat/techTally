import { createApp } from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './database';
import { connectRedis, disconnectRedis } from './redis';

const app = createApp();

let isShuttingDown = false;

const startServer = async () => {
  // Connect to infrastructure dependencies
  try {
    await connectDatabase();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn(`[Bootstrap] MongoDB initial connection warning: ${msg}`);
  }

  try {
    await connectRedis();
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    // eslint-disable-next-line no-console
    console.warn(`[Bootstrap] Redis initial connection warning: ${msg}`);
  }

  const server = app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`🚀 techyTally API listening on port ${env.PORT} (${env.NODE_ENV})`);
    // eslint-disable-next-line no-console
    console.log(`📡 Health endpoints:`);
    // eslint-disable-next-line no-console
    console.log(`   - Live:  http://localhost:${env.PORT}${env.API_PREFIX}/health/live`);
    // eslint-disable-next-line no-console
    console.log(`   - Ready: http://localhost:${env.PORT}${env.API_PREFIX}/health/ready`);
    // eslint-disable-next-line no-console
    console.log(`   - Full:  http://localhost:${env.PORT}${env.API_PREFIX}/health`);
  });

  const gracefulShutdown = async (signal: string): Promise<void> => {
    if (isShuttingDown) return;
    isShuttingDown = true;

    // eslint-disable-next-line no-console
    console.log(`\nReceived ${signal}. Shutting down techyTally API gracefully...`);

    const forceTimer = setTimeout(() => {
      // eslint-disable-next-line no-console
      console.error('Forced shutdown after 10s timeout.');
      process.exit(1);
    }, 10000);

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      });
      // eslint-disable-next-line no-console
      console.log('HTTP server closed.');

      await Promise.allSettled([
        disconnectDatabase(),
        disconnectRedis()
      ]);

      clearTimeout(forceTimer);
      // eslint-disable-next-line no-console
      console.log('techyTally API shutdown completed cleanly.');
      process.exit(0);
    } catch (err: unknown) {
      // eslint-disable-next-line no-console
      console.error('Error during shutdown:', err);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  };

  process.on('SIGTERM', () => {
    gracefulShutdown('SIGTERM').catch(() => process.exit(1));
  });
  process.on('SIGINT', () => {
    gracefulShutdown('SIGINT').catch(() => process.exit(1));
  });
};

if (require.main === module) {
  startServer().catch((err) => {
    // eslint-disable-next-line no-console
    console.error('Fatal API startup error:', err);
    process.exit(1);
  });
}

export { app, startServer };
