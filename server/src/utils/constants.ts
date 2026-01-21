/**
 * Application Constants
 */

// HTTP Status Codes
export const HTTP_STATUS = {
    OK: 200,
    CREATED: 201,
    NO_CONTENT: 204,
    BAD_REQUEST: 400,
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    UNPROCESSABLE_ENTITY: 422,
    TOO_MANY_REQUESTS: 429,
    INTERNAL_SERVER_ERROR: 500,
    SERVICE_UNAVAILABLE: 503,
} as const;

// Error Codes
export const ERROR_CODES = {
    VALIDATION_ERROR: 'VALIDATION_ERROR',
    NOT_FOUND: 'NOT_FOUND',
    DUPLICATE_ENTRY: 'DUPLICATE_ENTRY',
    DB_ERROR: 'DB_ERROR',
    QUEUE_ERROR: 'QUEUE_ERROR',
    PARSE_ERROR: 'PARSE_ERROR',
    NETWORK_ERROR: 'NETWORK_ERROR',
    UNKNOWN: 'UNKNOWN',
} as const;

// Job Types
export const JOB_TYPES = [
    'full-time',
    'part-time',
    'contract',
    'freelance',
    'internship',
] as const;

// Import Log Status
export const IMPORT_STATUS = {
    PENDING: 'pending',
    PROCESSING: 'processing',
    COMPLETED: 'completed',
    FAILED: 'failed',
} as const;

// Queue Names
export const QUEUE_NAMES = {
    JOB_IMPORT: 'job-import',
} as const;

// Pagination Defaults
export const PAGINATION = {
    DEFAULT_PAGE: 1,
    DEFAULT_LIMIT: 10,
    MAX_LIMIT: 100,
} as const;

// API Timeouts
export const TIMEOUTS = {
    FEED_FETCH: 30000, // 30 seconds
    DB_QUERY: 10000, // 10 seconds
} as const;

// Cron Schedules
export const CRON_SCHEDULES = {
    HOURLY: '0 * * * *', // Every hour at minute 0
    DAILY_CLEANUP: '0 2 * * *', // Daily at 2 AM
    HEALTH_CHECK: '*/5 * * * *', // Every 5 minutes
} as const;
