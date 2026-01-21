/**
 * API Types and Interfaces
 */

// Pagination metadata
export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    pages: number;
}

// Standard API response
export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    };
    pagination?: PaginationMeta;
}

// Dashboard statistics
export interface DashboardStats {
    overview: {
        totalJobs: number;
        activeJobs: number;
        totalSources: number;
        lastImportAt: string | null;
    };
    today: {
        newJobs: number;
        updatedJobs: number;
        failedJobs: number;
        importsRun: number;
    };
    thisWeek: {
        newJobs: number;
        updatedJobs: number;
        failedJobs: number;
        importsRun: number;
    };
    byCategory: Array<{ category: string; count: number }>;
    bySource: Array<{ source: string; count: number }>;
}

// Recent import summary
export interface RecentImport {
    batchId: string;
    startedAt: string;
    status: string;
    totalNew: number;
    totalUpdated: number;
    totalFailed: number;
    duration?: number;
}
