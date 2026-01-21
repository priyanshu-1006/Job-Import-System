import mongoose, { Document, Schema, Model } from 'mongoose';
import { JOB_TYPES } from '../utils/constants';

/**
 * Job Interface
 */
export interface IJob extends Document {
    guid: string;
    sourceUrl: string;
    title: string;
    company: string;
    location: string;
    jobType: string;
    category: string;
    description: string;
    salary?: string;
    applicationUrl: string;
    publishedAt: Date;
    isActive: boolean;
    importBatchId: string;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Job Schema
 */
const JobSchema = new Schema<IJob>(
    {
        guid: {
            type: String,
            required: [true, 'GUID is required'],
            trim: true,
        },
        sourceUrl: {
            type: String,
            required: [true, 'Source URL is required'],
            trim: true,
        },
        title: {
            type: String,
            required: [true, 'Title is required'],
            trim: true,
            index: true,
        },
        company: {
            type: String,
            required: [true, 'Company is required'],
            trim: true,
            index: true,
        },
        location: {
            type: String,
            default: 'Remote',
            trim: true,
        },
        jobType: {
            type: String,
            default: 'full-time',
            enum: {
                values: JOB_TYPES,
                message: '{VALUE} is not a valid job type',
            },
        },
        category: {
            type: String,
            trim: true,
            index: true,
        },
        description: {
            type: String,
            required: [true, 'Description is required'],
        },
        salary: {
            type: String,
            trim: true,
        },
        applicationUrl: {
            type: String,
            required: [true, 'Application URL is required'],
            trim: true,
        },
        publishedAt: {
            type: Date,
            default: Date.now,
            index: true,
        },
        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },
        importBatchId: {
            type: String,
            index: true,
        },
    },
    {
        timestamps: true,
        toJSON: { virtuals: true },
        toObject: { virtuals: true },
    }
);

// Compound unique index for deduplication
JobSchema.index({ guid: 1, sourceUrl: 1 }, { unique: true });

// Text search index
JobSchema.index(
    { title: 'text', description: 'text', company: 'text' },
    { weights: { title: 10, company: 5, description: 1 } }
);

// Query indexes
JobSchema.index({ createdAt: -1 });
JobSchema.index({ category: 1, isActive: 1 });
JobSchema.index({ jobType: 1, isActive: 1 });

/**
 * Static Methods
 */
interface JobModel extends Model<IJob> {
    findByGuid(guid: string, sourceUrl: string): Promise<IJob | null>;
    countByCategory(): Promise<Array<{ _id: string; count: number }>>;
    countBySource(): Promise<Array<{ _id: string; count: number }>>;
}

JobSchema.statics.findByGuid = function (
    guid: string,
    sourceUrl: string
): Promise<IJob | null> {
    return this.findOne({ guid, sourceUrl });
};

JobSchema.statics.countByCategory = function (): Promise<
    Array<{ _id: string; count: number }>
> {
    return this.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
    ]);
};

JobSchema.statics.countBySource = function (): Promise<
    Array<{ _id: string; count: number }>
> {
    return this.aggregate([
        { $match: { isActive: true } },
        {
            $group: {
                _id: {
                    $cond: {
                        if: { $regexMatch: { input: '$sourceUrl', regex: /jobicy/ } },
                        then: 'jobicy.com',
                        else: 'higheredjobs.com',
                    },
                },
                count: { $sum: 1 },
            },
        },
        { $sort: { count: -1 } },
    ]);
};

// Export model
const Job = mongoose.model<IJob, JobModel>('Job', JobSchema);

export default Job;
