import { Router } from 'express';
import { queueController } from '../controllers';

const router = Router();

/**
 * Queue Routes
 * Base path: /api/v1/queue
 */

// GET /queue/status - Get current queue status
router.get('/status', queueController.getStatus.bind(queueController));

// POST /queue/pause - Pause the job queue
router.post('/pause', queueController.pause.bind(queueController));

// POST /queue/resume - Resume the job queue
router.post('/resume', queueController.resume.bind(queueController));

// POST /queue/retry-failed - Retry all failed jobs
router.post('/retry-failed', queueController.retryFailed.bind(queueController));

// POST /queue/clean - Clean old jobs
router.post('/clean', queueController.clean.bind(queueController));

// POST /queue/drain - Remove all waiting jobs
router.post('/drain', queueController.drain.bind(queueController));

export default router;
