import { Request, Response, NextFunction } from 'express';
import { importLogService } from '../services';
import { ApiError } from '../middlewares';
import { HTTP_STATUS, PAGINATION } from '../utils';
import { ImportLogFilterInput } from '../validators';

/**
 * Import Log Controller
 * Handles all import log HTTP endpoints
 */
class ImportLogController {
    /**
     * GET /import-logs
     * Get paginated list of import logs
     */
    async getLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const filters = req.query as unknown as ImportLogFilterInput;
            const result = await importLogService.getLogs(filters);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { logs: result.logs },
                pagination: result.pagination,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /import-logs/:batchId
     * Get import details by batch ID
     */
    async getByBatchId(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { batchId } = req.params;

            const result = await importLogService.getByBatchId(batchId);

            if (!result) {
                throw ApiError.notFound(`No import logs found for batch: ${batchId}`);
            }

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: result,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /import-logs/:batchId/failures
     * Get failure details for a batch
     */
    async getFailures(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { batchId } = req.params;
            const page = parseInt(req.query.page as string) || PAGINATION.DEFAULT_PAGE;
            const limit = parseInt(req.query.limit as string) || 20;

            const result = await importLogService.getFailures(batchId, page, limit);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { failures: result.failures },
                pagination: result.pagination,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /import-logs/recent
     * Get recent imports summary
     */
    async getRecentImports(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const limit = parseInt(req.query.limit as string) || 10;

            const imports = await importLogService.getRecentImports(limit);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { imports },
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const importLogController = new ImportLogController();
export default importLogController;
