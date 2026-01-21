import { z } from 'zod';
import { IMPORT_STATUS } from '../utils/constants';

/**
 * Import log filter validation schema
 */
export const importLogFilterSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    status: z.enum([
        IMPORT_STATUS.PENDING,
        IMPORT_STATUS.PROCESSING,
        IMPORT_STATUS.COMPLETED,
        IMPORT_STATUS.FAILED,
    ]).optional(),
    sourceUrl: z.string().url().optional(),
    fromDate: z.string().datetime().optional(),
    toDate: z.string().datetime().optional(),
    batchId: z.string().optional(),
});

/**
 * Batch ID validation schema
 */
export const batchIdSchema = z.object({
    batchId: z.string().min(1, 'Batch ID is required'),
});

// Export types
export type ImportLogFilterInput = z.infer<typeof importLogFilterSchema>;
export type BatchIdInput = z.infer<typeof batchIdSchema>;
