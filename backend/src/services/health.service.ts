import { connectDatabase } from '../config/database';
import { connectRedis } from '../config/redis';

export interface HealthCheckResult {
  status: 'healthy' | 'unhealthy';
  services: {
    database: boolean;
    redis: boolean;
  };
}

export async function checkSystemHealth(): Promise<HealthCheckResult> {
  const dbConnected = await connectDatabase();
  const redisConnected = await connectRedis();

  const isHealthy = dbConnected && redisConnected;

  return {
    status: isHealthy ? 'healthy' : 'unhealthy',
    services: {
      database: dbConnected,
      redis: redisConnected,
    },
  };
}
