import { z } from 'zod';
import { JOB_TYPES } from '../utils/constants';

/**
 * Job validation schema for parsed jobs
 */
export const parsedJobSchema = z.object({
    guid: z.string().min(1, 'GUID is required'),
    title: z.string().min(1, 'Title is required').max(500, 'Title too long'),
    company: z.string().min(1, 'Company is required').max(200, 'Company name too long'),
    location: z.string().max(200, 'Location too long').default('Remote'),
    description: z.string().min(1, 'Description is required'),
    link: z.string().url('Valid URL is required'),
    pubDate: z.string(),
    category: z.string().optional(),
    salary: z.string().optional(),
    jobType: z.string().optional(),
});

/**
 * Job filter validation schema
 */
export const jobFilterSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    sortBy: z.enum(['createdAt', 'publishedAt', 'title', 'company']).default('createdAt'),
    sortOrder: z.enum(['asc', 'desc']).default('desc'),
    category: z.string().optional(),
    jobType: z.enum(JOB_TYPES).optional(),
    isActive: z.coerce.boolean().optional(),
    search: z.string().max(200).optional(),
    fromDate: z.string().datetime().optional(),
    toDate: z.string().datetime().optional(),
    source: z.string().optional(),
});

/**
 * Job search validation schema
 */
export const jobSearchSchema = z.object({
    q: z.string().min(1, 'Search query is required').max(200, 'Query too long'),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
});

/**
 * Import trigger validation schema
 */
export const importTriggerSchema = z.object({
    sources: z.array(z.string()).optional(),
    forceRefresh: z.boolean().default(false),
});

// Export types
export type ParsedJobInput = z.infer<typeof parsedJobSchema>;
export type JobFilterInput = z.infer<typeof jobFilterSchema>;
export type JobSearchInput = z.infer<typeof jobSearchSchema>;
export type ImportTriggerInput = z.infer<typeof importTriggerSchema>;
