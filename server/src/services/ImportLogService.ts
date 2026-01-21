import { ImportLog } from '../models';
import { logger, IMPORT_STATUS } from '../utils';
import { ImportLogFilterInput } from '../validators';
import { IFailure } from '../types';

/**
 * Import Log Service
 * Handles import log operations and statistics
 */
class ImportLogService {
    /**
     * Get paginated import logs
     */
    async getLogs(filters: ImportLogFilterInput) {
        const { page = 1, limit = 10, status, sourceUrl, fromDate, toDate, batchId } = filters;

        const query: Record<string, unknown> = {};

        if (status) query.status = status;
        if (sourceUrl) query.sourceUrl = sourceUrl;
        if (batchId) query.batchId = batchId;
        if (fromDate || toDate) {
            query.startedAt = {};
            if (fromDate) (query.startedAt as Record<string, Date>).$gte = new Date(fromDate);
            if (toDate) (query.startedAt as Record<string, Date>).$lte = new Date(toDate);
        }

        const skip = (page - 1) * limit;

        const [logs, total] = await Promise.all([
            ImportLog.find(query)
                .select('-failures')
                .sort({ startedAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            ImportLog.countDocuments(query),
        ]);

        return {
            logs,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Get import log by batch ID
     */
    async getByBatchId(batchId: string) {
        const logs = await ImportLog.find({ batchId }).sort({ startedAt: 1 }).lean();

        if (logs.length === 0) {
            return null;
        }

        // Aggregate batch summary
        const summary = logs.reduce(
            (acc, log) => ({
                totalSources: acc.totalSources + 1,
                totalFetched: acc.totalFetched + log.totalFetched,
                totalNew: acc.totalNew + log.newJobs,
                totalUpdated: acc.totalUpdated + log.updatedJobs,
                totalFailed: acc.totalFailed + log.failedJobs,
            }),
            { totalSources: 0, totalFetched: 0, totalNew: 0, totalUpdated: 0, totalFailed: 0 }
        );

        // Calculate batch timing
        const startedAt = logs[0].startedAt;
        const completedLogs = logs.filter((l) => l.completedAt);
        const completedAt = completedLogs.length > 0
            ? new Date(Math.max(...completedLogs.map((l) => l.completedAt!.getTime())))
            : undefined;
        const totalDuration = completedAt
            ? completedAt.getTime() - startedAt.getTime()
            : undefined;

        return {
            batchId,
            sources: logs.map((log) => ({
                sourceUrl: log.sourceUrl,
                totalFetched: log.totalFetched,
                newJobs: log.newJobs,
                updatedJobs: log.updatedJobs,
                failedJobs: log.failedJobs,
                status: log.status,
                duration: log.duration,
            })),
            summary,
            startedAt,
            completedAt,
            totalDuration,
        };
    }

    /**
     * Get failure details for a batch
     */
    async getFailures(batchId: string, page = 1, limit = 20) {
        const logs = await ImportLog.find({ batchId, failedJobs: { $gt: 0 } })
            .select('sourceUrl failures')
            .lean();

        // Flatten all failures
        const allFailures: Array<IFailure & { sourceUrl: string }> = [];
        for (const log of logs) {
            for (const failure of log.failures) {
                allFailures.push({ ...failure, sourceUrl: log.sourceUrl });
            }
        }

        const total = allFailures.length;
        const start = (page - 1) * limit;
        const failures = allFailures.slice(start, start + limit);

        return {
            failures,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Get recent imports summary
     */
    async getRecentImports(limit = 10) {
        // Aggregate by batch ID
        const recentBatches = await ImportLog.aggregate([
            { $sort: { startedAt: -1 } },
            {
                $group: {
                    _id: '$batchId',
                    startedAt: { $first: '$startedAt' },
                    totalNew: { $sum: '$newJobs' },
                    totalUpdated: { $sum: '$updatedJobs' },
                    totalFailed: { $sum: '$failedJobs' },
                    statuses: { $push: '$status' },
                    maxCompletedAt: { $max: '$completedAt' },
                },
            },
            { $sort: { startedAt: -1 } },
            { $limit: limit },
        ]);

        return recentBatches.map((batch) => {
            // Determine overall status - default to completed
            const getStatus = (): string => {
                if (batch.statuses.includes(IMPORT_STATUS.PROCESSING)) {
                    return IMPORT_STATUS.PROCESSING;
                }
                if (batch.statuses.includes(IMPORT_STATUS.PENDING)) {
                    return IMPORT_STATUS.PENDING;
                }
                if (batch.statuses.every((s: string) => s === IMPORT_STATUS.FAILED)) {
                    return IMPORT_STATUS.FAILED;
                }
                return IMPORT_STATUS.COMPLETED;
            };
            const status = getStatus();

            return {
                batchId: batch._id,
                startedAt: batch.startedAt,
                status,
                totalNew: batch.totalNew,
                totalUpdated: batch.totalUpdated,
                totalFailed: batch.totalFailed,
                duration: batch.maxCompletedAt
                    ? batch.maxCompletedAt.getTime() - batch.startedAt.getTime()
                    : undefined,
            };
        });
    }

    /**
     * Get import statistics for today
     */
    async getTodayStats() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const result = await ImportLog.aggregate([
            { $match: { startedAt: { $gte: today } } },
            {
                $group: {
                    _id: null,
                    newJobs: { $sum: '$newJobs' },
                    updatedJobs: { $sum: '$updatedJobs' },
                    failedJobs: { $sum: '$failedJobs' },
                    importsRun: { $sum: 1 },
                },
            },
        ]);

        return result[0] || { newJobs: 0, updatedJobs: 0, failedJobs: 0, importsRun: 0 };
    }

    /**
     * Get import statistics for this week
     */
    async getWeekStats() {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        weekAgo.setHours(0, 0, 0, 0);

        const result = await ImportLog.aggregate([
            { $match: { startedAt: { $gte: weekAgo } } },
            {
                $group: {
                    _id: null,
                    newJobs: { $sum: '$newJobs' },
                    updatedJobs: { $sum: '$updatedJobs' },
                    failedJobs: { $sum: '$failedJobs' },
                    importsRun: { $sum: 1 },
                },
            },
        ]);

        return result[0] || { newJobs: 0, updatedJobs: 0, failedJobs: 0, importsRun: 0 };
    }

    /**
     * Get last import timestamp
     */
    async getLastImportTime(): Promise<Date | null> {
        const lastLog = await ImportLog.findOne()
            .sort({ startedAt: -1 })
            .select('startedAt')
            .lean();

        return lastLog?.startedAt || null;
    }

    /**
     * Update import log metrics
     */
    async incrementMetrics(
        importLogId: string,
        metrics: { newJobs?: number; updatedJobs?: number; failedJobs?: number; totalProcessed?: number }
    ) {
        const update: Record<string, number> = {};

        if (metrics.newJobs) update.newJobs = metrics.newJobs;
        if (metrics.updatedJobs) update.updatedJobs = metrics.updatedJobs;
        if (metrics.failedJobs) update.failedJobs = metrics.failedJobs;
        if (metrics.totalProcessed) update.totalProcessed = metrics.totalProcessed;

        return ImportLog.findByIdAndUpdate(
            importLogId,
            { $inc: update },
            { new: true }
        );
    }

    /**
     * Add failure to import log
     */
    async addFailure(importLogId: string, failure: IFailure) {
        return ImportLog.findByIdAndUpdate(
            importLogId,
            {
                $push: { failures: failure },
                $inc: { failedJobs: 1, totalProcessed: 1 },
            },
            { new: true }
        );
    }

    /**
     * Mark import log as completed
     */
    async markCompleted(importLogId: string) {
        const log = await ImportLog.findById(importLogId);
        if (!log) return null;

        log.status = IMPORT_STATUS.COMPLETED;
        log.completedAt = new Date();
        log.duration = log.completedAt.getTime() - log.startedAt.getTime();
        return log.save();
    }
}

// Export singleton instance
export const importLogService = new ImportLogService();
export default importLogService;
