import app from './app';
import { env } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { connectRedis } from './config/redis';
import { initSystemWorker } from './jobs/workers/system.worker';
import { systemHealthQueue } from './jobs/queues/system.queue';
import { logger } from './utils/logger';

async function bootstrap() {
  logger.info('🚀 Starting Hospital ERP Backend API...');

  // 1. Check PostgreSQL Database Connectivity
  const dbConnected = await connectDatabase();
  if (dbConnected) {
    logger.info('✅ PostgreSQL Database connected successfully');
  } else {
    logger.warn('⚠️ PostgreSQL Database connection failed (Verify docker container is running)');
  }

  // 2. Check Redis Connectivity
  const redisConnected = await connectRedis();
  if (redisConnected) {
    logger.info('✅ Redis connected successfully');

    // Initialize BullMQ worker & submit test verification job
    try {
      initSystemWorker();
      await systemHealthQueue.add('health-check-verification', {
        taskName: 'init-verification',
        timestamp: new Date().toISOString(),
      });
      logger.info('✅ BullMQ test queue & worker initialized');
    } catch (err) {
      logger.error('❌ BullMQ initialization error:', err);
    }
  } else {
    logger.warn('⚠️ Redis connection failed (Verify docker container is running)');
  }

  // 3. Start Express HTTP Server
  const server = app.listen(env.PORT, () => {
    logger.info(`✨ Hospital ERP Server running on http://localhost:${env.PORT}`);
    logger.info(`🏥 Health Check endpoint available at http://localhost:${env.PORT}${env.API_PREFIX}/health`);
  });

  // Graceful Shutdown
  const handleShutdown = async (signal: string) => {
    logger.info(`Received ${signal}. Shutting down server gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      logger.info('Server and Database connection closed cleanly.');
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => handleShutdown('SIGTERM'));
  process.on('SIGINT', () => handleShutdown('SIGINT'));
}

bootstrap().catch((err) => {
  logger.error('Fatal bootstrapping error:', err);
  process.exit(1);
});
