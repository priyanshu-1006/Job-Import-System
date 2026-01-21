import { Request, Response, NextFunction } from 'express';
import { Job } from '../models';
import { importLogService } from '../services';
import { getEnabledFeeds } from '../config/feedSources';
import { HTTP_STATUS } from '../utils';
import { DashboardStats } from '../types';

/**
 * Dashboard Controller
 * Handles dashboard and statistics endpoints
 */
class DashboardController {
    /**
     * GET /dashboard/stats
     * Get overall dashboard statistics
     */
    async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const [
                totalJobs,
                activeJobs,
                lastImportAt,
                todayStats,
                weekStats,
                byCategory,
                bySource,
            ] = await Promise.all([
                Job.countDocuments(),
                Job.countDocuments({ isActive: true }),
                importLogService.getLastImportTime(),
                importLogService.getTodayStats(),
                importLogService.getWeekStats(),
                (Job as any).countByCategory(),
                (Job as any).countBySource(),
            ]);

            const stats: DashboardStats = {
                overview: {
                    totalJobs,
                    activeJobs,
                    totalSources: getEnabledFeeds().length,
                    lastImportAt: lastImportAt?.toISOString() || null,
                },
                today: {
                    newJobs: todayStats.newJobs,
                    updatedJobs: todayStats.updatedJobs,
                    failedJobs: todayStats.failedJobs,
                    importsRun: todayStats.importsRun,
                },
                thisWeek: {
                    newJobs: weekStats.newJobs,
                    updatedJobs: weekStats.updatedJobs,
                    failedJobs: weekStats.failedJobs,
                    importsRun: weekStats.importsRun,
                },
                byCategory: byCategory.map((c: any) => ({
                    category: c._id || 'unknown',
                    count: c.count,
                })),
                bySource: bySource.map((s: any) => ({
                    source: s._id,
                    count: s.count,
                })),
            };

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: stats,
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /dashboard/recent-imports
     * Get recent import summaries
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
export const dashboardController = new DashboardController();
export default dashboardController;
