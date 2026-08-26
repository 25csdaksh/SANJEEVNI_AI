import { Worker } from 'bullmq';
import { SYSTEM_QUEUE_NAME } from '../queues/system.queue';
import { processSystemHealthJob } from '../processors/system.processor';
import { redisConfig } from '../../config/redis';
import { logger } from '../../utils/logger';

export function initSystemWorker(): Worker {
  const worker = new Worker(SYSTEM_QUEUE_NAME, processSystemHealthJob, {
    connection: redisConfig,
  });

  worker.on('completed', (job) => {
    logger.info(`[BullMQ Worker] Job ${job.id} completed successfully`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`[BullMQ Worker] Job ${job?.id} failed with error: ${err.message}`);
  });

  return worker;
}
