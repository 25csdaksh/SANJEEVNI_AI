import { Request, Response, NextFunction } from 'express';
import { checkSystemHealth } from '../services/health.service';
import { logger } from '../utils/logger';

export async function getHealthStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const health = await checkSystemHealth();

    if (health.status !== 'healthy') {
      logger.warn('[HealthCheck] System health check reported degraded services:', health.services);
    }

    res.status(200).json({
      success: true,
      message: 'Hospital ERP API is running',
    });
  } catch (error) {
    next(error);
  }
}
