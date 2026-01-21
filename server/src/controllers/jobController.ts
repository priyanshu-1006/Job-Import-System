import { Request, Response, NextFunction } from 'express';
import { Job } from '../models';
import { ApiError } from '../middlewares';
import { HTTP_STATUS, PAGINATION } from '../utils';
import { JobFilterInput, JobSearchInput } from '../validators';
import { jobFetcherService } from '../services';

/**
 * Job Controller
 * Handles all job-related HTTP endpoints
 */
class JobController {
    /**
     * GET /jobs
     * Get paginated list of jobs
     */
    async getJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const {
                page = PAGINATION.DEFAULT_PAGE,
                limit = PAGINATION.DEFAULT_LIMIT,
                sortBy = 'createdAt',
                sortOrder = 'desc',
                category,
                jobType,
                isActive,
                search,
                fromDate,
                toDate,
                source,
            } = req.query as unknown as JobFilterInput;

            // Build query
            const query: Record<string, unknown> = {};

            if (category) query.category = category;
            if (jobType) query.jobType = jobType;
            if (typeof isActive === 'boolean') query.isActive = isActive;
            if (source) query.sourceUrl = { $regex: source, $options: 'i' };

            if (fromDate || toDate) {
                query.publishedAt = {};
                if (fromDate) (query.publishedAt as Record<string, Date>).$gte = new Date(fromDate);
                if (toDate) (query.publishedAt as Record<string, Date>).$lte = new Date(toDate);
            }

            // Build sort
            const sort: Record<string, 1 | -1> = {
                [sortBy]: sortOrder === 'asc' ? 1 : -1,
            };

            // Execute query
            let jobQuery = Job.find(query);

            // Handle text search separately
            if (search) {
                jobQuery = Job.find({ ...query, $text: { $search: search } });
            }

            const skip = (page - 1) * limit;

            const [jobs, total] = await Promise.all([
                jobQuery
                    .sort(sort)
                    .skip(skip)
                    .limit(limit)
                    .select('-description') // Exclude large description field in list view
                    .lean(),
                Job.countDocuments(query),
            ]);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { jobs },
                pagination: {
                    page,
                    limit,
                    total,
                    pages: Math.ceil(total / limit),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/:id
     * Get job by ID
     */
    async getJobById(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const job = await Job.findById(id).lean();

            if (!job) {
                throw ApiError.notFound('Job not found');
            }

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { job },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/search
     * Search jobs
     */
    async searchJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const {
                q,
                page = PAGINATION.DEFAULT_PAGE,
                limit = PAGINATION.DEFAULT_LIMIT,
            } = req.query as unknown as JobSearchInput;

            const skip = (page - 1) * limit;

            // Use text search with score
            const [jobs, countResult] = await Promise.all([
                Job.find(
                    { $text: { $search: q }, isActive: true },
                    { score: { $meta: 'textScore' } }
                )
                    .sort({ score: { $meta: 'textScore' } })
                    .skip(skip)
                    .limit(limit)
                    .select('-description')
                    .lean(),
                Job.countDocuments({ $text: { $search: q }, isActive: true }),
            ]);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { jobs },
                pagination: {
                    page,
                    limit,
                    total: countResult,
                    pages: Math.ceil(countResult / limit),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /jobs/import/trigger
     * Manually trigger job import
     */
    async triggerImport(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { sources } = req.body as { sources?: string[] };

            let batchId: string;

            if (sources && sources.length > 0) {
                batchId = await jobFetcherService.fetchSpecificFeeds(sources);
            } else {
                batchId = await jobFetcherService.fetchAllFeeds();
            }

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    batchId,
                    message: 'Import triggered successfully',
                    sourcesQueued: sources?.length || jobFetcherService.getEnabledSources().length,
                    estimatedTime: '2-5 minutes',
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * DELETE /jobs/:id
     * Soft delete a job
     */
    async deleteJob(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;

            const job = await Job.findByIdAndUpdate(
                id,
                { isActive: false },
                { new: true }
            );

            if (!job) {
                throw ApiError.notFound('Job not found');
            }

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Job deactivated successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/stats
     * Get job statistics
     */
    async getStats(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const [totalJobs, activeJobs, byCategory, bySource] = await Promise.all([
                Job.countDocuments(),
                Job.countDocuments({ isActive: true }),
                (Job as any).countByCategory(),
                (Job as any).countBySource(),
            ]);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    totalJobs,
                    activeJobs,
                    byCategory: byCategory.map((c: any) => ({
                        category: c._id || 'unknown',
                        count: c.count,
                    })),
                    bySource: bySource.map((s: any) => ({
                        source: s._id,
                        count: s.count,
                    })),
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /jobs/sources
     * Get available feed sources
     */
    async getSources(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const sources = jobFetcherService.getSources();

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: { sources },
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const jobController = new JobController();
export default jobController;
