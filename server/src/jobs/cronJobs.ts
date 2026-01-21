import cron from 'node-cron';
import { jobFetcherService } from '../services';
import { logger, CRON_SCHEDULES } from '../utils';

/**
 * Scheduled job: Fetch all feeds (hourly)
 */
function scheduleHourlyFetch(): cron.ScheduledTask {
    return cron.schedule(CRON_SCHEDULES.HOURLY, async () => {
        logger.info('⏰ Cron: Starting scheduled job import...');

        try {
            const batchId = await jobFetcherService.fetchAllFeeds();
            logger.info(`✅ Cron: Import triggered with batch ID: ${batchId}`);
        } catch (error) {
            logger.error('❌ Cron: Job import failed:', error);
        }
    });
}

/**
 * Scheduled job: Health check (every 5 minutes)
 */
function scheduleHealthCheck(): cron.ScheduledTask {
    return cron.schedule(CRON_SCHEDULES.HEALTH_CHECK, () => {
        logger.debug('💓 Cron: Health check - Worker is alive');
    });
}

/**
 * Start all cron jobs
 */
export function startCronJobs(): void {
    const hourlyFetch = scheduleHourlyFetch();
    const healthCheck = scheduleHealthCheck();

    logger.info('📅 Cron jobs scheduled:');
    logger.info(`  - Hourly feed import: ${CRON_SCHEDULES.HOURLY}`);
    logger.info(`  - Health check: ${CRON_SCHEDULES.HEALTH_CHECK}`);

    // Handle graceful shutdown
    process.on('SIGINT', () => {
        hourlyFetch.stop();
        healthCheck.stop();
        logger.info('Cron jobs stopped');
    });

    process.on('SIGTERM', () => {
        hourlyFetch.stop();
        healthCheck.stop();
        logger.info('Cron jobs stopped');
    });
}

/**
 * Trigger immediate import (for testing)
 */
export async function triggerImmediateImport(): Promise<string> {
    logger.info('🚀 Manual trigger: Starting immediate job import...');
    return jobFetcherService.fetchAllFeeds();
}

export default { startCronJobs, triggerImmediateImport };
