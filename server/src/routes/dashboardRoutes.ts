import { Router } from 'express';
import { dashboardController } from '../controllers';

const router = Router();

/**
 * Dashboard Routes
 * Base path: /api/v1/dashboard
 */

// GET /dashboard/stats - Get overall dashboard statistics
router.get('/stats', dashboardController.getStats.bind(dashboardController));

// GET /dashboard/recent-imports - Get recent import summaries
router.get('/recent-imports', dashboardController.getRecentImports.bind(dashboardController));

export default router;
