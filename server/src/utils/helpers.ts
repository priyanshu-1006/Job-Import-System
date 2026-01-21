/**
 * Generate a unique batch ID for import tracking
 * Format: batch_YYYYMMDD_HHmmss_random
 */
export const generateBatchId = (): string => {
    const now = new Date();
    const datePart = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const randomPart = Math.random().toString(36).substring(2, 8);
    return `batch_${datePart}_${randomPart}`;
};

/**
 * Sleep for specified milliseconds
 */
export const sleep = (ms: number): Promise<void> => {
    return new Promise((resolve) => setTimeout(resolve, ms));
};

/**
 * Retry a function with exponential backoff
 */
export const retryWithBackoff = async <T>(
    fn: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
): Promise<T> => {
    let lastError: Error | undefined;

    for (let attempt = 0; attempt < maxRetries; attempt++) {
        try {
            return await fn();
        } catch (error) {
            lastError = error as Error;
            if (attempt < maxRetries - 1) {
                const delay = baseDelay * Math.pow(2, attempt);
                await sleep(delay);
            }
        }
    }

    throw lastError;
};

/**
 * Truncate string to specified length
 */
export const truncateString = (str: string, maxLength: number): string => {
    if (str.length <= maxLength) return str;
    return str.slice(0, maxLength - 3) + '...';
};

/**
 * Sanitize HTML content - remove tags
 */
export const stripHtml = (html: string): string => {
    return html
        .replace(/<[^>]*>/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};

/**
 * Parse date string safely
 */
export const parseDate = (dateStr: string | undefined): Date => {
    if (!dateStr) return new Date();

    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? new Date() : parsed;
};

/**
 * Format duration in human readable format
 */
export const formatDuration = (ms: number): string => {
    if (ms < 1000) return `${ms}ms`;
    if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
    if (ms < 3600000) return `${(ms / 60000).toFixed(1)}m`;
    return `${(ms / 3600000).toFixed(1)}h`;
};

/**
 * Extract domain from URL
 */
export const extractDomain = (url: string): string => {
    try {
        const urlObj = new URL(url);
        return urlObj.hostname;
    } catch {
        return url;
    }
};

/**
 * Generate a unique GUID from job data
 */
export const generateJobGuid = (
    sourceGuid: string | undefined,
    link: string,
    title: string
): string => {
    // Use source GUID if available
    if (sourceGuid && typeof sourceGuid === 'string' && sourceGuid.trim()) {
        return sourceGuid.trim();
    }

    // Fallback to link-based GUID
    if (link) {
        return link.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 100);
    }

    // Last resort: title-based GUID
    return title.replace(/[^a-zA-Z0-9]/g, '_').slice(0, 100);
};
