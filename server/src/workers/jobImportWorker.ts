import { Worker, Job } from 'bullmq';
import { redisOptions } from '../config/redis';
import { Job as JobModel, ImportLog } from '../models';
import { logger, ERROR_CODES, IMPORT_STATUS } from '../utils';
import { parsedJobSchema } from '../validators';
import { QueueJobData } from '../types';
import { parseDate, stripHtml } from '../utils/helpers';

/**
 * Process a single job from the queue
 */
async function processJob(job: Job<QueueJobData>): Promise<void> {
    const { job: jobData, sourceUrl, batchId, category, importLogId } = job.data;

    const startTime = Date.now();

    try {
        // Validate job data
        const validationResult = parsedJobSchema.safeParse(jobData);

        if (!validationResult.success) {
            const errorMessage = validationResult.error.issues
                .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
                .join(', ');

            throw {
                code: ERROR_CODES.VALIDATION_ERROR,
                message: `Validation failed: ${errorMessage}`,
            };
        }

        const validatedJob = validationResult.data;

        // Clean and prepare job data
        const cleanDescription = stripHtml(validatedJob.description).slice(0, 10000);
        const publishedAt = parseDate(validatedJob.pubDate);

        // Upsert job - insert if new, update if exists
        const existingJob = await JobModel.findOne({
            guid: validatedJob.guid,
            sourceUrl: sourceUrl,
        });

        let isNew = false;

        if (existingJob) {
            // Update existing job
            await JobModel.updateOne(
                { _id: existingJob._id },
                {
                    $set: {
                        title: validatedJob.title,
                        company: validatedJob.company,
                        location: validatedJob.location || 'Remote',
                        description: cleanDescription,
                        applicationUrl: validatedJob.link,
                        publishedAt: publishedAt,
                        category: category || validatedJob.category || 'general',
                        jobType: validatedJob.jobType || 'full-time',
                        salary: validatedJob.salary,
                        isActive: true,
                        importBatchId: batchId,
                    },
                }
            );
        } else {
            // Create new job
            await JobModel.create({
                guid: validatedJob.guid,
                sourceUrl: sourceUrl,
                title: validatedJob.title,
                company: validatedJob.company,
                location: validatedJob.location || 'Remote',
                description: cleanDescription,
                applicationUrl: validatedJob.link,
                publishedAt: publishedAt,
                category: category || validatedJob.category || 'general',
                jobType: validatedJob.jobType || 'full-time',
                salary: validatedJob.salary,
                isActive: true,
                importBatchId: batchId,
            });
            isNew = true;
        }

        // Update import log metrics atomically
        await ImportLog.findByIdAndUpdate(importLogId, {
            $inc: {
                totalProcessed: 1,
                [isNew ? 'newJobs' : 'updatedJobs']: 1,
            },
        });

        const duration = Date.now() - startTime;
        logger.debug(
            `✅ Processed job "${validatedJob.title.slice(0, 40)}..." (${isNew ? 'new' : 'updated'}) in ${duration}ms`
        );
    } catch (error: any) {
        const duration = Date.now() - startTime;
        const errorCode = error.code || ERROR_CODES.UNKNOWN;
        const errorMessage = error.message || 'Unknown error occurred';

        logger.error(`❌ Job processing failed (${duration}ms): ${errorMessage}`);

        // Log failure to import log
        await ImportLog.findByIdAndUpdate(importLogId, {
            $inc: {
                totalProcessed: 1,
                failedJobs: 1,
            },
            $push: {
                failures: {
                    jobGuid: jobData.guid || 'unknown',
                    error: errorMessage,
                    errorCode: errorCode,
                    timestamp: new Date(),
                    rawData: {
                        title: jobData.title?.slice(0, 100),
                        link: jobData.link,
                    },
                    retryCount: job.attemptsMade,
                },
            },
        });

        // Rethrow to trigger BullMQ retry mechanism
        throw new Error(errorMessage);
    }
}

/**
 * Start the job import worker
 */
export function startWorker(): Worker {
    const concurrency = parseInt(process.env.QUEUE_CONCURRENCY || '5', 10);

    const worker = new Worker<QueueJobData>('job-import', processJob, {
        connection: redisOptions,
        concurrency,
        limiter: {
            max: 100,
            duration: 60000, // Max 100 jobs per minute
        },
    });

    // Worker event handlers
    worker.on('completed', (job) => {
        logger.debug(`Job ${job.id} completed`);
    });

    worker.on('failed', (job, err) => {
        logger.warn(`Job ${job?.id} failed: ${err.message}`);
    });

    worker.on('error', (err) => {
        logger.error('Worker error:', err);
    });

    worker.on('active', (job) => {
        logger.debug(`Job ${job.id} started processing`);
    });

    worker.on('stalled', (jobId) => {
        logger.warn(`Job ${jobId} stalled`);
    });

    worker.on('progress', (job, progress) => {
        logger.debug(`Job ${job.id} progress: ${progress}%`);
    });

    logger.info(`🔧 Worker started with concurrency: ${concurrency}`);
    return worker;
}

/**
 * Check and finalize completed import batches
 */
export async function checkAndFinalizeBatches(): Promise<void> {
    try {
        // Find import logs that are still processing
        const processingLogs = await ImportLog.find({
            status: IMPORT_STATUS.PROCESSING,
        }).lean();

        for (const log of processingLogs) {
            // Check if all jobs for this log have been processed
            if (log.totalProcessed >= log.totalFetched && log.totalFetched > 0) {
                await ImportLog.findByIdAndUpdate(log._id, {
                    status: IMPORT_STATUS.COMPLETED,
                    completedAt: new Date(),
                    duration: new Date().getTime() - (log.startedAt as Date).getTime(),
                });

                logger.info(`✅ Import log ${log._id} marked as completed`);
            }
        }
    } catch (error) {
        logger.error('Error finalizing batches:', error);
    }
}

export default { startWorker, checkAndFinalizeBatches };
