import { Request, Response, NextFunction } from 'express';
import { queueService } from '../services';
import { HTTP_STATUS } from '../utils';

/**
 * Queue Controller
 * Handles queue management endpoints
 */
class QueueController {
    /**
     * GET /queue/status
     * Get current queue status
     */
    async getStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const status = await queueService.getStatus();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: status,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /queue/pause
     * Pause the job queue
     */
    async pause(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await queueService.pause();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Queue paused successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /queue/resume
     * Resume the job queue
     */
    async resume(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await queueService.resume();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Queue resumed successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /queue/retry-failed
     * Retry all failed jobs
     */
    async retryFailed(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const retriedCount = await queueService.retryFailedJobs();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    retriedCount,
                    message: `${retriedCount} failed jobs have been requeued`,
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /queue/clean
     * Clean old completed and failed jobs
     */
    async clean(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await queueService.clean();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Queue cleaned successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /queue/drain
     * Remove all waiting jobs
     */
    async drain(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            await queueService.drain();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Queue drained successfully',
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const queueController = new QueueController();
export default queueController;
