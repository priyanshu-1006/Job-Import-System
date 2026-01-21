import mongoose, { Document, Schema, Model } from 'mongoose';
import { IMPORT_STATUS, ERROR_CODES } from '../utils/constants';
import { IFailure, ImportStatus } from '../types';

/**
 * Import Log Interface
 */
export interface IImportLog extends Document {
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

/**
 * Failure Sub-Schema
 */
const FailureSchema = new Schema<IFailure>(
    {
        jobGuid: {
            type: String,
            required: true,
        },
        error: {
            type: String,
            required: true,
        },
        errorCode: {
            type: String,
            enum: Object.values(ERROR_CODES),
            default: ERROR_CODES.UNKNOWN,
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
        rawData: {
            type: Schema.Types.Mixed,
        },
        retryCount: {
            type: Number,
            default: 0,
        },
    },
    { _id: false }
);

/**
 * Import Log Schema
 */
const ImportLogSchema = new Schema<IImportLog>(
    {
        batchId: {
            type: String,
            required: [true, 'Batch ID is required'],
            index: true,
        },
        sourceUrl: {
            type: String,
            required: [true, 'Source URL is required'],
        },
        totalFetched: {
            type: Number,
            default: 0,
            min: 0,
        },
        totalProcessed: {
            type: Number,
            default: 0,
            min: 0,
        },
        newJobs: {
            type: Number,
            default: 0,
            min: 0,
        },
        updatedJobs: {
            type: Number,
            default: 0,
            min: 0,
        },
        failedJobs: {
            type: Number,
            default: 0,
            min: 0,
        },
        failures: {
            type: [FailureSchema],
            default: [],
        },
        startedAt: {
            type: Date,
            default: Date.now,
        },
        completedAt: {
            type: Date,
        },
        duration: {
            type: Number,
            min: 0,
        },
        status: {
            type: String,
            enum: Object.values(IMPORT_STATUS),
            default: IMPORT_STATUS.PENDING,
            index: true,
        },
    },
    {
        timestamps: true,
    }
);

// Indexes for queries
ImportLogSchema.index({ createdAt: -1 });
ImportLogSchema.index({ batchId: 1, status: 1 });
ImportLogSchema.index({ startedAt: -1 });

/**
 * Static methods
 */
interface ImportLogModel extends Model<IImportLog> {
    getByBatchId(batchId: string): Promise<IImportLog[]>;
    getRecentImports(limit: number): Promise<IImportLog[]>;
    getBatchSummary(batchId: string): Promise<{
        totalSources: number;
        totalFetched: number;
        totalNew: number;
        totalUpdated: number;
        totalFailed: number;
    }>;
}

ImportLogSchema.statics.getByBatchId = function (
    batchId: string
): Promise<IImportLog[]> {
    return this.find({ batchId }).sort({ startedAt: 1 });
};

ImportLogSchema.statics.getRecentImports = function (
    limit: number
): Promise<IImportLog[]> {
    return this.find()
        .sort({ startedAt: -1 })
        .limit(limit)
        .select('-failures');
};

ImportLogSchema.statics.getBatchSummary = async function (
    batchId: string
): Promise<{
    totalSources: number;
    totalFetched: number;
    totalNew: number;
    totalUpdated: number;
    totalFailed: number;
}> {
    const result = await this.aggregate([
        { $match: { batchId } },
        {
            $group: {
                _id: '$batchId',
                totalSources: { $sum: 1 },
                totalFetched: { $sum: '$totalFetched' },
                totalNew: { $sum: '$newJobs' },
                totalUpdated: { $sum: '$updatedJobs' },
                totalFailed: { $sum: '$failedJobs' },
            },
        },
    ]);

    return (
        result[0] || {
            totalSources: 0,
            totalFetched: 0,
            totalNew: 0,
            totalUpdated: 0,
            totalFailed: 0,
        }
    );
};

/**
 * Instance methods
 */
ImportLogSchema.methods.markAsCompleted = function (): Promise<IImportLog> {
    this.status = IMPORT_STATUS.COMPLETED;
    this.completedAt = new Date();
    this.duration = this.completedAt.getTime() - this.startedAt.getTime();
    return this.save();
};

ImportLogSchema.methods.markAsFailed = function (
    error: string
): Promise<IImportLog> {
    this.status = IMPORT_STATUS.FAILED;
    this.completedAt = new Date();
    this.duration = this.completedAt.getTime() - this.startedAt.getTime();
    this.failures.push({
        jobGuid: 'BATCH_FAILURE',
        error,
        errorCode: ERROR_CODES.UNKNOWN,
        timestamp: new Date(),
        retryCount: 0,
    });
    return this.save();
};

// Export model
const ImportLog = mongoose.model<IImportLog, ImportLogModel>(
    'ImportLog',
    ImportLogSchema
);

export default ImportLog;
