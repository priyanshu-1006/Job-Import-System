/**
 * Job Types and Interfaces
 */

// Raw job data from XML parsing
export interface ParsedJob {
    guid: string;
    title: string;
    company: string;
    location: string;
    description: string;
    link: string;
    pubDate: string;
    category?: string;
    salary?: string;
    jobType?: string;
}

// Job document in MongoDB
export interface IJobDocument {
    _id: string;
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
    createdAt: Date;
    updatedAt: Date;
    isActive: boolean;
    importBatchId: string;
}

// API response for jobs
export interface JobResponse {
    _id: string;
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
    publishedAt: string;
    createdAt: string;
    updatedAt: string;
    isActive: boolean;
}

// Job filter options
export interface JobFilterOptions {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    category?: string;
    jobType?: string;
    isActive?: boolean;
    search?: string;
    fromDate?: string;
    toDate?: string;
    source?: string;
}
