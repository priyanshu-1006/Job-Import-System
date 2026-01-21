import { Queue, QueueOptions } from 'bullmq';
import { redisOptions } from './redis';
import logger from '../utils/logger';

/**
 * BullMQ Queue Configuration
 */
const queueOptions: QueueOptions = {
    connection: redisOptions,
    defaultJobOptions: {
        attempts: parseInt(process.env.QUEUE_MAX_RETRIES || '3', 10),
        backoff: {
            type: 'exponential',
            delay: 1000, // Start with 1 second
        },
        removeOnComplete: {
            age: 3600, // Keep completed jobs for 1 hour
            count: 1000, // Keep max 1000 completed jobs
        },
        removeOnFail: {
            age: 86400, // Keep failed jobs for 24 hours
        },
    },
};

/**
 * Main job import queue
 */
export const jobImportQueue = new Queue('job-import', queueOptions);

// Log queue events
jobImportQueue.on('error', (err) => {
    logger.error('Queue error:', err);
});

/**
 * Get queue metrics
 */
export const getQueueMetrics = async () => {
    const [waiting, active, completed, failed, delayed, paused] = await Promise.all([
        jobImportQueue.getWaitingCount(),
        jobImportQueue.getActiveCount(),
        jobImportQueue.getCompletedCount(),
        jobImportQueue.getFailedCount(),
        jobImportQueue.getDelayedCount(),
        jobImportQueue.isPaused(),
    ]);

    return {
        waiting,
        active,
        completed,
        failed,
        delayed,
        paused,
    };
};

export default jobImportQueue;
