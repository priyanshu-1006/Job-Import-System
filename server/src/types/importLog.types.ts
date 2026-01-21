/**
 * Import Log Types and Interfaces
 */

import { ERROR_CODES, IMPORT_STATUS } from '../utils/constants';

// Error code type
export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

// Import status type
export type ImportStatus = (typeof IMPORT_STATUS)[keyof typeof IMPORT_STATUS];

// Failure record for import logs
export interface IFailure {
    jobGuid: string;
    error: string;
    errorCode: ErrorCode;
    timestamp: Date;
    rawData?: object;
    retryCount: number;
}

// Import log document in MongoDB
export interface IImportLogDocument {
    _id: string;
    batchId: string;
    sourceUrl: string;
    totalFetched: number;
    totalProcessed: number;
    newJobs: number;
    updatedJobs: number;
    failedJobs: number;
    failures: IFailure[];
    startedAt: Date;
    completedAt?: Date;
    duration?: number;
    status: ImportStatus;
    createdAt: Date;
    updatedAt: Date;
}

// API response for import logs
export interface ImportLogResponse {
    _id: string;
    batchId: string;
    sourceUrl: string;
    totalFetched: number;
    totalProcessed: number;
    newJobs: number;
    updatedJobs: number;
    failedJobs: number;
    status: string;
    startedAt: string;
    completedAt?: string;
    duration?: number;
}

// Import log filter options
export interface ImportLogFilterOptions {
    page?: number;
    limit?: number;
    status?: ImportStatus;
    sourceUrl?: string;
    fromDate?: string;
    toDate?: string;
}

// Batch summary
export interface BatchSummary {
    batchId: string;
    totalSources: number;
    totalFetched: number;
    totalNew: number;
    totalUpdated: number;
    totalFailed: number;
    startedAt: Date;
    completedAt?: Date;
    totalDuration?: number;
}
