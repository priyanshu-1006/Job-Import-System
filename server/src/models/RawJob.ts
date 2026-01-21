import mongoose, { Document, Schema } from 'mongoose';

/**
 * Raw Job Interface
 * Stores original fetched data for auditing and debugging
 */
export interface IRawJob extends Document {
    sourceUrl: string;
    rawData: string; // Original XML as string
    parsedData?: object; // Parsed JSON data
    fetchedAt: Date;
    batchId: string;
    itemCount: number;
    createdAt: Date;
    updatedAt: Date;
}

/**
 * Raw Job Schema
 */
const RawJobSchema = new Schema<IRawJob>(
    {
        sourceUrl: {
            type: String,
            required: [true, 'Source URL is required'],
            index: true,
        },
        rawData: {
            type: String,
            required: [true, 'Raw data is required'],
        },
        parsedData: {
            type: Schema.Types.Mixed,
        },
        fetchedAt: {
            type: Date,
            default: Date.now,
        },
        batchId: {
            type: String,
            required: [true, 'Batch ID is required'],
            index: true,
        },
        itemCount: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

// TTL index - automatically delete after 7 days
RawJobSchema.index({ createdAt: 1 }, { expireAfterSeconds: 604800 });

// Compound index for queries
RawJobSchema.index({ batchId: 1, sourceUrl: 1 });

// Export model
const RawJob = mongoose.model<IRawJob>('RawJob', RawJobSchema);

export default RawJob;
