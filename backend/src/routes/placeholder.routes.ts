import { Router, Request, Response } from 'express';
import { sendSuccess } from '../utils/response';

export function createPlaceholderRouter(moduleName: string): Router {
  const router = Router();

  router.all('*', (_req: Request, res: Response) => {
    sendSuccess(res, `${moduleName} module API placeholder endpoint (Phase 01)`, {
      module: moduleName,
      status: 'placeholder',
    });
  });

  return router;
}
