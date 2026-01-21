import axios, { AxiosInstance, AxiosError } from 'axios';

// API Base URL
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

// Create axios instance
const api: AxiosInstance = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000,
});

import Cookies from 'js-cookie';

// Request interceptor for authentication
api.interceptors.request.use(
    (config) => {
        const token = Cookies.get('accessToken');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor for error handling and token refresh (simplified)
api.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
        // Handle 401 Unauthorized - logout user or refresh token
        if (error.response?.status === 401) {
            // For now, simple redirect to login on 401
            if (typeof window !== 'undefined' && !window.location.pathname.includes('/login')) {
                Cookies.remove('accessToken');
                Cookies.remove('refreshToken');
                Cookies.remove('user');
                window.location.href = '/login';
            }
        }
        console.error('API Error:', error.response?.data || error.message);
        return Promise.reject(error);
    }
);

// Types
export interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'viewer';
    lastLoginAt?: string;
    createdAt: string;
}

export interface AuthResponse {
    user: User;
    accessToken: string;
    refreshToken: string;
}

export interface PaginationMeta {
    page: number;
    limit: number;
    total: number;
    pages: number;
}

export interface ApiResponse<T> {
    success: boolean;
    data?: T;
    message?: string;
    error?: {
        code: string;
        message: string;
    };
    pagination?: PaginationMeta;
}

export interface Job {
    _id: string;
    guid: string;
    sourceUrl: string;
    title: string;
    company: string;
    location: string;
    jobType: string;
    category: string;
    description?: string;
    salary?: string;
    applicationUrl: string;
    publishedAt: string;
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
}

export interface ImportLog {
    _id: string;
    batchId: string;
    sourceUrl: string;
    totalFetched: number;
    totalProcessed: number;
    newJobs: number;
    updatedJobs: number;
    failedJobs: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    startedAt: string;
    completedAt?: string;
    duration?: number;
}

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

export interface QueueStatus {
    queue: string;
    status: 'active' | 'paused';
    counts: {
        waiting: number;
        active: number;
        completed: number;
        failed: number;
        delayed: number;
    };
}

export interface RecentImport {
    batchId: string;
    startedAt: string;
    status: string;
    totalNew: number;
    totalUpdated: number;
    totalFailed: number;
    duration?: number;
}

// Auth API
export const authApi = {
    login: (data: any) => api.post<ApiResponse<AuthResponse>>('/auth/login', data),
    register: (data: any) => api.post<ApiResponse<AuthResponse>>('/auth/register', data),
    logout: () => api.post<ApiResponse<void>>('/auth/logout'),
    getProfile: () => api.get<ApiResponse<{ user: User }>>('/auth/me'),
    refreshToken: (refreshToken: string) => api.post<ApiResponse<{ accessToken: string; refreshToken: string }>>('/auth/refresh', { refreshToken }),
};

// Dashboard API
export const dashboardApi = {
    getStats: () => api.get<ApiResponse<DashboardStats>>('/dashboard/stats'),
    getRecentImports: (limit = 10) =>
        api.get<ApiResponse<{ imports: RecentImport[] }>>(`/dashboard/recent-imports?limit=${limit}`),
};

// Jobs API
export const jobsApi = {
    getAll: (params: {
        page?: number;
        limit?: number;
        category?: string;
        jobType?: string;
        search?: string;
    } = {}) => api.get<ApiResponse<{ jobs: Job[] }>>('/jobs', { params }),

    getById: (id: string) => api.get<ApiResponse<{ job: Job }>>(`/jobs/${id}`),

    search: (query: string, page = 1, limit = 10) =>
        api.get<ApiResponse<{ jobs: Job[] }>>(`/jobs/search`, { params: { q: query, page, limit } }),

    getStats: () => api.get<ApiResponse<{
        totalJobs: number;
        activeJobs: number;
        byCategory: Array<{ category: string; count: number }>;
        bySource: Array<{ source: string; count: number }>;
    }>>('/jobs/stats'),

    getSources: () => api.get<ApiResponse<{
        sources: Array<{
            id: string;
            url: string;
            name: string;
            category: string;
            enabled: boolean;
        }>
    }>>('/jobs/sources'),

    triggerImport: (sources?: string[]) =>
        api.post<ApiResponse<{ batchId: string; message: string }>>('/jobs/import/trigger', { sources }),

    deleteJob: (id: string) => api.delete(`/jobs/${id}`),
};

// Import Logs API
export const importLogsApi = {
    getAll: (params: {
        page?: number;
        limit?: number;
        status?: string;
    } = {}) => api.get<ApiResponse<{ logs: ImportLog[] }>>('/import-logs', { params }),

    getByBatchId: (batchId: string) =>
        api.get<ApiResponse<{
            batchId: string;
            sources: Array<{
                sourceUrl: string;
                totalFetched: number;
                newJobs: number;
                updatedJobs: number;
                failedJobs: number;
                status: string;
                duration?: number;
            }>;
            summary: {
                totalSources: number;
                totalFetched: number;
                newJobs: number;
                updatedJobs: number;
                failedJobs: number;
                totalFailed: number;
            };
            startedAt: string;
            completedAt?: string;
            totalDuration?: number;
        }>>(`/import-logs/${batchId}`),

    getFailures: (batchId: string, page = 1, limit = 20) =>
        api.get<ApiResponse<{
            failures: Array<{
                jobGuid: string;
                sourceUrl: string;
                error: string;
                errorCode: string;
                timestamp: string;
            }>
        }>>(`/import-logs/${batchId}/failures`, { params: { page, limit } }),

    getRecent: (limit = 10) =>
        api.get<ApiResponse<{ imports: RecentImport[] }>>('/import-logs/recent', { params: { limit } }),
};

// Queue API
export const queueApi = {
    getStatus: () => api.get<ApiResponse<QueueStatus>>('/queue/status'),
    pause: () => api.post<ApiResponse<{ message: string }>>('/queue/pause'),
    resume: () => api.post<ApiResponse<{ message: string }>>('/queue/resume'),
    retryFailed: () => api.post<ApiResponse<{ retriedCount: number; message: string }>>('/queue/retry-failed'),
    clean: () => api.post<ApiResponse<{ message: string }>>('/queue/clean'),
    drain: () => api.post<ApiResponse<{ message: string }>>('/queue/drain'),
};

export default api;
