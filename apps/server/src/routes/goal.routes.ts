import { Router } from 'express';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { getSupabaseClient } from '../config/database';
import { GoalController } from '../controllers/goal.controller';
import { GoalService } from '../services/goal.service';
import { GoalRepository } from '../repositories/goal.repository';
import { createAuthMiddleware, requireAuth } from '../middleware/auth.middleware';

type AsyncRequestHandler = (req: Request, res: Response, next: NextFunction) => Promise<void>;

let _goalRepository: GoalRepository | null = null;

function wrapAsync(handler: AsyncRequestHandler): RequestHandler {
  return (req, res, next): void => {
    void handler(req, res, next).catch(next);
  };
}

function getGoalRepository(): GoalRepository | null {
  if (_goalRepository) return _goalRepository;
  try {
    const supabase = getSupabaseClient();
    _goalRepository = new GoalRepository(supabase);
    return _goalRepository;
  } catch {
    return null;
  }
}

export function createGoalRouter(): Router {
  const goalService = new GoalService(getGoalRepository());
  const goalController = new GoalController(goalService);

  let authMiddleware: RequestHandler;
  try {
    authMiddleware = wrapAsync(createAuthMiddleware(getSupabaseClient()));
  } catch {
    // If DB is not configured, let local/dev requests continue to requireAuth.
    authMiddleware = (_req, _res, next): void => {
      next();
    };
  }

  const router = Router();

  router.post('/', authMiddleware, requireAuth, wrapAsync(goalController.createGoal));
  router.get('/', authMiddleware, requireAuth, wrapAsync(goalController.getGoals));
  router.post('/plan-preview', authMiddleware, requireAuth, wrapAsync(goalController.previewPlan));
  router.get('/:id', authMiddleware, requireAuth, wrapAsync(goalController.getGoal));
  router.post('/:id/plan', authMiddleware, requireAuth, wrapAsync(goalController.generatePlan));

  return router;
}
