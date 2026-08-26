import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';

export const NOTIFICATION_QUEUE = 'notifications';

@Processor(NOTIFICATION_QUEUE)
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  async process(job: Job<any, any, string>): Promise<any> {
    this.logger.log(`Processing background job: ${job.name} (ID: ${job.id})`);
    switch (job.name) {
      case 'sendAppointmentReminder':
        this.logger.log(`[Queue] Appointment reminder sent to: ${job.data.email}`);
        return { status: 'sent' };
      case 'sendWelcomeEmail':
        this.logger.log(`[Queue] Welcome email sent to: ${job.data.email}`);
        return { status: 'sent' };
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
        return { status: 'unknown' };
    }
  }
}
