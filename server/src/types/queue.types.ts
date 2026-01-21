/**
 * Queue Types and Interfaces
 */

import { ParsedJob } from './job.types';

// Job data structure for queue
export interface QueueJobData {
    job: ParsedJob;
    sourceUrl: string;
    batchId: string;
    category: string;
    importLogId: string;
}

// Queue status response
export interface QueueStatusResponse {
    queue: string;
    status: 'active' | 'paused';
    counts: {
        waiting: number;
        active: number;
        completed: number;
        failed: number;
        delayed: number;
    };
    workers?: {
        active: number;
        idle: number;
    };
    redis?: {
        connected: boolean;
        memory?: string;
    };
}

// Worker result
export interface WorkerResult {
    success: boolean;
    isNew: boolean;
    jobGuid: string;
    message?: string;
}
