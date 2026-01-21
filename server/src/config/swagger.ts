import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'Job Importer API',
            version: '1.0.0',
            description: `
        A scalable job import system that fetches jobs from external RSS/XML feeds,
        processes them via Redis queues, and provides comprehensive import tracking.
        
        ## Features
        - Multi-source RSS/XML job feed importing
        - Queue-based asynchronous processing with BullMQ
        - Comprehensive import history and error tracking
        - Dashboard statistics and analytics
        - Job deduplication and updates
      `,
            contact: {
                name: 'API Support',
                email: 'support@example.com',
            },
        },
        servers: [
            {
                url: 'http://localhost:5000/api/v1',
                description: 'Development server',
            },
            {
                url: '/api/v1',
                description: 'Production server',
            },
        ],
        tags: [
            { name: 'Dashboard', description: 'Dashboard and statistics endpoints' },
            { name: 'Jobs', description: 'Job management endpoints' },
            { name: 'Import Logs', description: 'Import history and tracking' },
            { name: 'Queue', description: 'Queue management operations' },
        ],
        components: {
            schemas: {
                Job: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string', description: 'MongoDB ObjectId' },
                        guid: { type: 'string', description: 'Unique job identifier from source' },
                        title: { type: 'string', description: 'Job title' },
                        company: { type: 'string', description: 'Company name' },
                        location: { type: 'string', description: 'Job location' },
                        description: { type: 'string', description: 'Job description' },
                        applicationUrl: { type: 'string', description: 'URL to apply' },
                        category: { type: 'string', description: 'Job category' },
                        jobType: { type: 'string', enum: ['full-time', 'part-time', 'contract', 'freelance', 'internship'] },
                        isActive: { type: 'boolean', description: 'Whether job is active' },
                        publishedAt: { type: 'string', format: 'date-time' },
                        createdAt: { type: 'string', format: 'date-time' },
                        updatedAt: { type: 'string', format: 'date-time' },
                    },
                },
                ImportLog: {
                    type: 'object',
                    properties: {
                        _id: { type: 'string' },
                        batchId: { type: 'string', description: 'Batch import identifier' },
                        sourceUrl: { type: 'string', description: 'Feed source URL' },
                        totalFetched: { type: 'number', description: 'Total jobs fetched' },
                        newJobs: { type: 'number', description: 'New jobs imported' },
                        updatedJobs: { type: 'number', description: 'Existing jobs updated' },
                        failedJobs: { type: 'number', description: 'Failed job imports' },
                        status: { type: 'string', enum: ['pending', 'processing', 'completed', 'failed'] },
                        startedAt: { type: 'string', format: 'date-time' },
                        completedAt: { type: 'string', format: 'date-time' },
                        duration: { type: 'number', description: 'Duration in milliseconds' },
                    },
                },
                DashboardStats: {
                    type: 'object',
                    properties: {
                        overview: {
                            type: 'object',
                            properties: {
                                totalJobs: { type: 'number' },
                                activeJobs: { type: 'number' },
                                totalSources: { type: 'number' },
                                lastImportAt: { type: 'string', format: 'date-time', nullable: true },
                            },
                        },
                        today: {
                            type: 'object',
                            properties: {
                                newJobs: { type: 'number' },
                                updatedJobs: { type: 'number' },
                                failedJobs: { type: 'number' },
                                importsRun: { type: 'number' },
                            },
                        },
                    },
                },
                QueueStatus: {
                    type: 'object',
                    properties: {
                        queue: { type: 'string' },
                        status: { type: 'string', enum: ['active', 'paused'] },
                        counts: {
                            type: 'object',
                            properties: {
                                waiting: { type: 'number' },
                                active: { type: 'number' },
                                completed: { type: 'number' },
                                failed: { type: 'number' },
                                delayed: { type: 'number' },
                            },
                        },
                    },
                },
                Error: {
                    type: 'object',
                    properties: {
                        success: { type: 'boolean', example: false },
                        error: {
                            type: 'object',
                            properties: {
                                code: { type: 'string' },
                                message: { type: 'string' },
                            },
                        },
                    },
                },
                Pagination: {
                    type: 'object',
                    properties: {
                        page: { type: 'number' },
                        limit: { type: 'number' },
                        total: { type: 'number' },
                        pages: { type: 'number' },
                    },
                },
            },
        },
    },
    apis: ['./src/routes/*.ts'], // Path to the API docs
};

export const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
