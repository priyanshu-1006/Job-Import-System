/**
 * Worker Entry Point
 * 
 * This file starts the background worker process for processing queued jobs.
 * Run separately from the main API server: npm run worker
 */

import 'dotenv/config';
import { connectDatabase } from '../config';
import { startWorker, checkAndFinalizeBatches } from './jobImportWorker';
import { logger } from '../utils';

let worker: ReturnType<typeof startWorker> | null = null;

/**
 * Initialize and start the worker
 */
async function main(): Promise<void> {
    logger.info('🚀 Starting Job Import Worker...');

    try {
        // Connect to MongoDB
        await connectDatabase();

        // Start the worker
        worker = startWorker();

        // Periodically check and finalize batches
        setInterval(async () => {
            await checkAndFinalizeBatches();
        }, 30000); // Every 30 seconds

        logger.info('✅ Worker is running and ready to process jobs');
    } catch (error) {
        logger.error('Failed to start worker:', error);
        process.exit(1);
    }
}

/**
 * Graceful shutdown handler
 */
async function shutdown(signal: string): Promise<void> {
    logger.info(`\n${signal} received. Shutting down gracefully...`);

    if (worker) {
        try {
            // Close the worker (finish current jobs)
            await worker.close();
            logger.info('Worker closed successfully');
        } catch (error) {
            logger.error('Error closing worker:', error);
        }
    }

    process.exit(0);
}

// Handle shutdown signals
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handle uncaught errors
process.on('uncaughtException', (error) => {
    logger.error('Uncaught Exception:', error);
    shutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Start the worker
main();
