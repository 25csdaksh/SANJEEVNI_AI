import { Queue } from 'bullmq';
import { redisConfig } from '../../config/redis';

export const SYSTEM_QUEUE_NAME = 'system-health-queue';

export const systemHealthQueue = new Queue(SYSTEM_QUEUE_NAME, {
  connection: redisConfig,
});
