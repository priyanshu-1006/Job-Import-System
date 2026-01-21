import { Request, Response, NextFunction } from 'express';
import { Job } from '../models';
import { HTTP_STATUS } from '../utils';

/**
 * Export Controller
 * Handles data export functionality
 */
class ExportController {
    /**
     * GET /export/jobs/csv
     * Export jobs to CSV format
     */
    async exportJobsCSV(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { category, limit = 1000 } = req.query;

            const query: Record<string, unknown> = { isActive: true };
            if (category) query.category = category;

            const jobs = await Job.find(query)
                .select('title company location jobType category applicationUrl publishedAt createdAt')
                .limit(Number(limit))
                .lean();

            // Generate CSV header
            const headers = [
                'Title',
                'Company',
                'Location',
                'Job Type',
                'Category',
                'Application URL',
                'Published Date',
                'Imported Date',
            ];

            // Generate CSV rows
            const rows = jobs.map((job) => [
                `"${(job.title || '').replace(/"/g, '""')}"`,
                `"${(job.company || '').replace(/"/g, '""')}"`,
                `"${(job.location || '').replace(/"/g, '""')}"`,
                `"${(job.jobType || '').replace(/"/g, '""')}"`,
                `"${(job.category || '').replace(/"/g, '""')}"`,
                `"${(job.applicationUrl || '').replace(/"/g, '""')}"`,
                job.publishedAt ? new Date(job.publishedAt).toISOString() : '',
                job.createdAt ? new Date(job.createdAt).toISOString() : '',
            ].join(','));

            const csv = [headers.join(','), ...rows].join('\n');

            // Set headers for file download
            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=jobs-export-${Date.now()}.csv`);
            res.send(csv);
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /export/jobs/json
     * Export jobs to JSON format
     */
    async exportJobsJSON(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { category, limit = 1000 } = req.query;

            const query: Record<string, unknown> = { isActive: true };
            if (category) query.category = category;

            const jobs = await Job.find(query)
                .select('-description -__v')
                .limit(Number(limit))
                .lean();

            res.setHeader('Content-Type', 'application/json');
            res.setHeader('Content-Disposition', `attachment; filename=jobs-export-${Date.now()}.json`);
            res.json({
                exportedAt: new Date().toISOString(),
                count: jobs.length,
                jobs,
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const exportController = new ExportController();
export default exportController;
