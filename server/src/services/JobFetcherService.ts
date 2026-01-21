import axios, { AxiosError, AxiosInstance } from 'axios';
import { FEED_SOURCES, getEnabledFeeds, getFeedById, FeedSource } from '../config/feedSources';
import { xmlParserService } from './XMLParserService';
import { queueService } from './QueueService';
import { ImportLog, RawJob } from '../models';
import { logger, generateBatchId, TIMEOUTS, IMPORT_STATUS } from '../utils';
import { ParsedJob, QueueJobData } from '../types';

/**
 * Job Fetcher Service
 * Handles fetching jobs from external RSS/XML feeds
 */
class JobFetcherService {
    private httpClient: AxiosInstance;

    constructor() {
        this.httpClient = axios.create({
            timeout: TIMEOUTS.FEED_FETCH,
            headers: {
                'User-Agent': 'JobImporter/1.0 (compatible; RSS reader)',
                Accept: 'application/xml, application/rss+xml, text/xml, */*',
            },
        });
    }

    /**
     * Fetch jobs from all enabled feeds
     */
    async fetchAllFeeds(): Promise<string> {
        const batchId = generateBatchId();
        const enabledFeeds = getEnabledFeeds();

        logger.info(`🚀 Starting batch import: ${batchId}`);
        logger.info(`📋 Processing ${enabledFeeds.length} feeds`);

        // Process feeds concurrently with limit
        const concurrencyLimit = 3;
        const results: Array<{ source: FeedSource; success: boolean; error?: string }> = [];

        for (let i = 0; i < enabledFeeds.length; i += concurrencyLimit) {
            const batch = enabledFeeds.slice(i, i + concurrencyLimit);
            const batchResults = await Promise.allSettled(
                batch.map((source) => this.fetchFeed(source, batchId))
            );

            batchResults.forEach((result, index) => {
                const source = batch[index];
                if (result.status === 'fulfilled') {
                    results.push({ source, success: true });
                } else {
                    results.push({
                        source,
                        success: false,
                        error: result.reason?.message || 'Unknown error',
                    });
                }
            });
        }

        const successCount = results.filter((r) => r.success).length;
        const failCount = results.filter((r) => !r.success).length;

        logger.info(`✅ Batch ${batchId} initiated: ${successCount} succeeded, ${failCount} failed`);
        return batchId;
    }

    /**
     * Fetch jobs from specific feed sources by ID
     */
    async fetchSpecificFeeds(sourceIds: string[]): Promise<string> {
        const batchId = generateBatchId();
        const sources = sourceIds
            .map((id) => getFeedById(id))
            .filter((source): source is FeedSource => source !== undefined);

        if (sources.length === 0) {
            throw new Error('No valid feed sources found for the given IDs');
        }

        logger.info(`🚀 Starting targeted import: ${batchId} (${sources.length} feeds)`);

        for (const source of sources) {
            await this.fetchFeed(source, batchId);
        }

        return batchId;
    }

    /**
     * Fetch jobs from a single feed
     */
    async fetchFeed(source: FeedSource, batchId: string): Promise<void> {
        const startTime = Date.now();

        // Create initial import log
        const importLog = await ImportLog.create({
            batchId,
            sourceUrl: source.url,
            status: IMPORT_STATUS.PROCESSING,
            startedAt: new Date(),
        });

        try {
            logger.info(`📥 Fetching: ${source.name}`);

            // Fetch XML data
            const response = await this.httpClient.get<string>(source.url, {
                responseType: 'text',
            });

            const xmlData = response.data;

            // Parse XML to JSON
            const jobs = await xmlParserService.parseXML(xmlData);
            logger.info(`📄 Parsed ${jobs.length} jobs from: ${source.name}`);

            // Store raw data for auditing
            await RawJob.create({
                sourceUrl: source.url,
                rawData: xmlData,
                parsedData: { itemCount: jobs.length },
                batchId,
                fetchedAt: new Date(),
                itemCount: jobs.length,
            });

            // Update log with fetched count
            importLog.totalFetched = jobs.length;
            await importLog.save();

            if (jobs.length === 0) {
                // Mark as completed with no jobs
                importLog.status = IMPORT_STATUS.COMPLETED;
                importLog.completedAt = new Date();
                importLog.duration = Date.now() - startTime;
                await importLog.save();
                logger.info(`✅ ${source.name}: No jobs to process`);
                return;
            }

            // Queue jobs for processing
            await this.queueJobsForProcessing(jobs, source, batchId, importLog._id.toString());

            logger.info(`✅ Queued ${jobs.length} jobs from: ${source.name}`);
        } catch (error) {
            const errorMessage =
                error instanceof AxiosError
                    ? `HTTP ${error.response?.status || 'error'}: ${error.message}`
                    : (error as Error).message;

            logger.error(`❌ Failed to fetch ${source.name}: ${errorMessage}`);

            // Update import log with failure
            importLog.status = IMPORT_STATUS.FAILED;
            importLog.completedAt = new Date();
            importLog.duration = Date.now() - startTime;
            importLog.failedJobs = 1;
            importLog.failures.push({
                jobGuid: 'FEED_FETCH',
                error: errorMessage,
                errorCode: 'NETWORK_ERROR',
                timestamp: new Date(),
                retryCount: 0,
            });
            await importLog.save();

            throw error;
        }
    }

    /**
     * Queue parsed jobs for background processing
     */
    private async queueJobsForProcessing(
        jobs: ParsedJob[],
        source: FeedSource,
        batchId: string,
        importLogId: string
    ): Promise<void> {
        // Prepare queue job data
        const queueJobs: QueueJobData[] = jobs.map((job) => ({
            job,
            sourceUrl: source.url,
            batchId,
            category: source.category,
            importLogId,
        }));

        // Add to queue in bulk
        await queueService.addBulkJobs(queueJobs);
    }

    /**
     * Get available feed sources
     */
    getSources(): FeedSource[] {
        return FEED_SOURCES;
    }

    /**
     * Get enabled feed sources
     */
    getEnabledSources(): FeedSource[] {
        return getEnabledFeeds();
    }

    /**
     * Check if a feed URL is accessible
     */
    async checkFeedHealth(url: string): Promise<{ accessible: boolean; error?: string }> {
        try {
            await this.httpClient.head(url);
            return { accessible: true };
        } catch (error) {
            return {
                accessible: false,
                error: (error as Error).message,
            };
        }
    }
}

// Export singleton instance
export const jobFetcherService = new JobFetcherService();
export default jobFetcherService;
