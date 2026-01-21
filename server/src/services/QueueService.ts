import { Job } from 'bullmq';
import { jobImportQueue, getQueueMetrics } from '../config/queue';
import { logger } from '../utils';
import { QueueJobData, QueueStatusResponse } from '../types';

/**
 * Queue Service
 * Manages job queue operations using BullMQ
 */
class QueueService {
    /**
     * Add a job to the import queue
     */
    async addJobToQueue(data: QueueJobData): Promise<Job> {
        try {
            const job = await jobImportQueue.add('process-job', data, {
                jobId: `${data.batchId}-${data.job.guid.slice(0, 50)}`,
                priority: 1,
            });

            logger.debug(`Added job to queue: ${data.job.title.slice(0, 50)}`);
            return job;
        } catch (error) {
            logger.error('Failed to add job to queue:', error);
            throw error;
        }
    }

    /**
     * Add multiple jobs to the queue in bulk
     */
    async addBulkJobs(jobs: QueueJobData[]): Promise<void> {
        try {
            const bulkJobs = jobs.map((data) => ({
                name: 'process-job',
                data,
                opts: {
                    jobId: `${data.batchId}-${data.job.guid.slice(0, 50)}`,
                    priority: 1,
                },
            }));

            await jobImportQueue.addBulk(bulkJobs);
            logger.info(`Added ${jobs.length} jobs to queue in bulk`);
        } catch (error) {
            logger.error('Failed to add bulk jobs to queue:', error);
            throw error;
        }
    }

    /**
     * Get current queue status
     */
    async getStatus(): Promise<QueueStatusResponse> {
        try {
            const metrics = await getQueueMetrics();
            const isPaused = await jobImportQueue.isPaused();

            return {
                queue: 'job-import',
                status: isPaused ? 'paused' : 'active',
                counts: {
                    waiting: metrics.waiting,
                    active: metrics.active,
                    completed: metrics.completed,
                    failed: metrics.failed,
                    delayed: metrics.delayed,
                },
            };
        } catch (error) {
            logger.error('Failed to get queue status:', error);
            throw error;
        }
    }

    /**
     * Pause the queue
     */
    async pause(): Promise<void> {
        await jobImportQueue.pause();
        logger.info('Queue paused');
    }

    /**
     * Resume the queue
     */
    async resume(): Promise<void> {
        await jobImportQueue.resume();
        logger.info('Queue resumed');
    }

    /**
     * Get failed jobs
     */
    async getFailedJobs(start = 0, end = 20): Promise<Job[]> {
        return jobImportQueue.getFailed(start, end);
    }

    /**
     * Retry all failed jobs
     */
    async retryFailedJobs(): Promise<number> {
        const failed = await jobImportQueue.getFailed();
        let retriedCount = 0;

        for (const job of failed) {
            try {
                await job.retry();
                retriedCount++;
            } catch (error) {
                logger.error(`Failed to retry job ${job.id}:`, error);
            }
        }

        logger.info(`Retried ${retriedCount} failed jobs`);
        return retriedCount;
    }

    /**
     * Clean completed and failed jobs
     */
    async clean(grace: number = 3600000): Promise<void> {
        await jobImportQueue.clean(grace, 1000, 'completed');
        await jobImportQueue.clean(grace * 24, 1000, 'failed');
        logger.info('Queue cleaned');
    }

    /**
     * Drain the queue (remove all waiting jobs)
     */
    async drain(): Promise<void> {
        await jobImportQueue.drain();
        logger.info('Queue drained');
    }

    /**
     * Get job by ID
     */
    async getJob(jobId: string): Promise<Job | undefined> {
        return jobImportQueue.getJob(jobId);
    }

    /**
     * Get waiting jobs count for a batch
     */
    async getBatchPendingCount(batchId: string): Promise<number> {
        const waiting = await jobImportQueue.getWaiting();
        const active = await jobImportQueue.getActive();

        const allPending = [...waiting, ...active];
        return allPending.filter((job) => job.data?.batchId === batchId).length;
    }
}

// Export singleton instance
export const queueService = new QueueService();
export default queueService;
