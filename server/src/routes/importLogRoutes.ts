import { Router } from 'express';
import { importLogController } from '../controllers';
import { validateQuery } from '../middlewares';
import { importLogFilterSchema } from '../validators';

const router = Router();

/**
 * Import Log Routes
 * Base path: /api/v1/import-logs
 */

// GET /import-logs - List all import logs (paginated)
router.get(
    '/',
    validateQuery(importLogFilterSchema),
    importLogController.getLogs.bind(importLogController)
);

// GET /import-logs/recent - Get recent imports summary
router.get('/recent', importLogController.getRecentImports.bind(importLogController));

// GET /import-logs/:batchId - Get import details by batch ID
router.get('/:batchId', importLogController.getByBatchId.bind(importLogController));

// GET /import-logs/:batchId/failures - Get failures for a batch
router.get('/:batchId/failures', importLogController.getFailures.bind(importLogController));

export default router;
