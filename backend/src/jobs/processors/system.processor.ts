import { Job } from 'bullmq';
import { logger } from '../../utils/logger';

export interface SystemJobData {
  taskName: string;
  timestamp: string;
}

export async function processSystemHealthJob(job: Job<SystemJobData>): Promise<{ success: boolean }> {
  logger.info(`[BullMQ Worker] Processing job ID: ${job.id}, task: ${job.data.taskName}`);
  return { success: true };
}
