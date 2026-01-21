# 🛠️ Implementation Guide

Step-by-step implementation guide for building the Scalable Job Importer system.

---

## 📋 Table of Contents

1. [Phase 1: Project Setup](#phase-1-project-setup)
2. [Phase 2: Backend Core](#phase-2-backend-core)
3. [Phase 3: Queue System](#phase-3-queue-system)
4. [Phase 4: Job Processing](#phase-4-job-processing)
5. [Phase 5: Frontend Dashboard](#phase-5-frontend-dashboard)
6. [Phase 6: Testing & Optimization](#phase-6-testing--optimization)

---

## 📌 Phase 1: Project Setup

### 1.1 Initialize Project Structure

```bash
# Create project directory
mkdir FreeLancing
cd FreeLancing

# Initialize Git
git init

# Create folder structure
mkdir -p server/src/{config,models,services,workers,jobs,routes,controllers,middlewares,utils,types,validators}
mkdir -p client
mkdir -p docs
```

### 1.2 Setup Backend

```bash
cd server

# Initialize Node.js project
npm init -y

# Install dependencies
npm install express mongoose bullmq ioredis axios xml2js node-cron zod winston cors helmet dotenv

# Install dev dependencies
npm install -D typescript @types/node @types/express @types/cors ts-node-dev nodemon

# Initialize TypeScript
npx tsc --init
```

**`tsconfig.json`:**
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "commonjs",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

**`package.json` scripts:**
```json
{
  "scripts": {
    "dev": "ts-node-dev --respawn --transpile-only src/app.ts",
    "build": "tsc",
    "start": "node dist/app.js",
    "worker": "ts-node-dev --respawn --transpile-only src/workers/index.ts",
    "lint": "eslint src/**/*.ts"
  }
}
```

### 1.3 Setup Frontend

```bash
cd client

# Create Next.js app
npx create-next-app@latest . --typescript --tailwind --eslint --app --src-dir

# Install additional dependencies
npm install axios date-fns lucide-react
```

---

## 🔧 Phase 2: Backend Core

### 2.1 Configuration Files

**`src/config/database.ts`:**
```typescript
import mongoose from 'mongoose';
import logger from '../utils/logger';

const connectDatabase = async (): Promise<void> => {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/job-importer';
    
    await mongoose.connect(uri);
    
    logger.info('✅ MongoDB connected successfully');
    
    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected');
    });
  } catch (error) {
    logger.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

export default connectDatabase;
```

**`src/config/redis.ts`:**
```typescript
import { Redis } from 'ioredis';
import logger from '../utils/logger';

const createRedisConnection = (): Redis => {
  const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  });

  redis.on('connect', () => {
    logger.info('✅ Redis connected successfully');
  });

  redis.on('error', (err) => {
    logger.error('Redis connection error:', err);
  });

  return redis;
};

export const redisConnection = createRedisConnection();
export default redisConnection;
```

**`src/config/feedSources.ts`:**
```typescript
export interface FeedSource {
  id: string;
  url: string;
  name: string;
  category: string;
  type: 'rss' | 'xml';
}

export const FEED_SOURCES: FeedSource[] = [
  {
    id: 'jobicy-all',
    url: 'https://jobicy.com/?feed=job_feed',
    name: 'Jobicy - All Jobs',
    category: 'general',
    type: 'rss',
  },
  {
    id: 'jobicy-smm',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
    name: 'Jobicy - Social Media Marketing',
    category: 'smm',
    type: 'rss',
  },
  {
    id: 'jobicy-seller-france',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
    name: 'Jobicy - Sales (France)',
    category: 'sales',
    type: 'rss',
  },
  {
    id: 'jobicy-design',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
    name: 'Jobicy - Design & Multimedia',
    category: 'design',
    type: 'rss',
  },
  {
    id: 'jobicy-data-science',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=data-science',
    name: 'Jobicy - Data Science',
    category: 'data-science',
    type: 'rss',
  },
  {
    id: 'jobicy-copywriting',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
    name: 'Jobicy - Copywriting',
    category: 'copywriting',
    type: 'rss',
  },
  {
    id: 'jobicy-business',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=business',
    name: 'Jobicy - Business',
    category: 'business',
    type: 'rss',
  },
  {
    id: 'jobicy-management',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=management',
    name: 'Jobicy - Management',
    category: 'management',
    type: 'rss',
  },
  {
    id: 'higheredjobs',
    url: 'https://www.higheredjobs.com/rss/articleFeed.cfm',
    name: 'HigherEdJobs - Articles',
    category: 'education',
    type: 'rss',
  },
];
```

### 2.2 Models

**`src/models/Job.ts`:**
```typescript
import mongoose, { Document, Schema } from 'mongoose';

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
  createdAt: Date;
  updatedAt: Date;
  isActive: boolean;
  importBatchId: string;
}

const JobSchema = new Schema<IJob>(
  {
    guid: {
      type: String,
      required: true,
    },
    sourceUrl: {
      type: String,
      required: true,
    },
    title: {
      type: String,
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: true,
      index: true,
    },
    location: {
      type: String,
      default: 'Remote',
    },
    jobType: {
      type: String,
      default: 'full-time',
      enum: ['full-time', 'part-time', 'contract', 'freelance', 'internship'],
    },
    category: {
      type: String,
      index: true,
    },
    description: {
      type: String,
      required: true,
    },
    salary: String,
    applicationUrl: {
      type: String,
      required: true,
    },
    publishedAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    importBatchId: {
      type: String,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound unique index for deduplication
JobSchema.index({ guid: 1, sourceUrl: 1 }, { unique: true });

// Text search index
JobSchema.index({ title: 'text', description: 'text', company: 'text' });

export default mongoose.model<IJob>('Job', JobSchema);
```

**`src/models/RawJob.ts`:**
```typescript
import mongoose, { Document, Schema } from 'mongoose';

export interface IRawJob extends Document {
  sourceUrl: string;
  rawData: object;
  fetchedAt: Date;
  batchId: string;
}

const RawJobSchema = new Schema<IRawJob>(
  {
    sourceUrl: {
      type: String,
      required: true,
      index: true,
    },
    rawData: {
      type: Schema.Types.Mixed,
      required: true,
    },
    fetchedAt: {
      type: Date,
      default: Date.now,
    },
    batchId: {
      type: String,
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// TTL index - automatically delete after 7 days
RawJobSchema.index({ createdAt: 1 }, { expireAfterSeconds: 604800 });

export default mongoose.model<IRawJob>('RawJob', RawJobSchema);
```

**`src/models/ImportLog.ts`:**
```typescript
import mongoose, { Document, Schema } from 'mongoose';

export interface IFailure {
  jobGuid: string;
  error: string;
  errorCode: string;
  timestamp: Date;
  rawData?: object;
  retryCount: number;
}

export interface IImportLog extends Document {
  batchId: string;
  sourceUrl: string;
  totalFetched: number;
  totalProcessed: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failures: IFailure[];
  startedAt: Date;
  completedAt?: Date;
  duration?: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
}

const FailureSchema = new Schema<IFailure>({
  jobGuid: String,
  error: String,
  errorCode: {
    type: String,
    enum: ['VALIDATION_ERROR', 'DB_ERROR', 'PARSE_ERROR', 'NETWORK_ERROR', 'UNKNOWN'],
  },
  timestamp: { type: Date, default: Date.now },
  rawData: Schema.Types.Mixed,
  retryCount: { type: Number, default: 0 },
});

const ImportLogSchema = new Schema<IImportLog>(
  {
    batchId: {
      type: String,
      required: true,
      index: true,
    },
    sourceUrl: {
      type: String,
      required: true,
    },
    totalFetched: {
      type: Number,
      default: 0,
    },
    totalProcessed: {
      type: Number,
      default: 0,
    },
    newJobs: {
      type: Number,
      default: 0,
    },
    updatedJobs: {
      type: Number,
      default: 0,
    },
    failedJobs: {
      type: Number,
      default: 0,
    },
    failures: [FailureSchema],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    duration: Number,
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IImportLog>('ImportLog', ImportLogSchema);
```

### 2.3 Services

**`src/services/XMLParserService.ts`:**
```typescript
import xml2js from 'xml2js';
import logger from '../utils/logger';

interface ParsedJob {
  guid: string;
  title: string;
  company: string;
  location: string;
  description: string;
  link: string;
  pubDate: string;
  category?: string;
}

export class XMLParserService {
  private parser: xml2js.Parser;

  constructor() {
    this.parser = new xml2js.Parser({
      explicitArray: false,
      trim: true,
      normalize: true,
    });
  }

  async parseXML(xmlData: string): Promise<ParsedJob[]> {
    try {
      const result = await this.parser.parseStringPromise(xmlData);
      
      // Handle RSS feed structure
      if (result.rss?.channel?.item) {
        const items = Array.isArray(result.rss.channel.item)
          ? result.rss.channel.item
          : [result.rss.channel.item];
        
        return items.map((item: any) => this.normalizeRSSItem(item));
      }

      // Handle Atom feed structure
      if (result.feed?.entry) {
        const entries = Array.isArray(result.feed.entry)
          ? result.feed.entry
          : [result.feed.entry];
        
        return entries.map((entry: any) => this.normalizeAtomEntry(entry));
      }

      logger.warn('Unknown feed format');
      return [];
    } catch (error) {
      logger.error('XML parsing error:', error);
      throw error;
    }
  }

  private normalizeRSSItem(item: any): ParsedJob {
    return {
      guid: item.guid?._ || item.guid || item.link || '',
      title: item.title || 'Untitled',
      company: this.extractCompany(item),
      location: this.extractLocation(item),
      description: item.description || item['content:encoded'] || '',
      link: item.link || '',
      pubDate: item.pubDate || new Date().toISOString(),
      category: item.category || undefined,
    };
  }

  private normalizeAtomEntry(entry: any): ParsedJob {
    return {
      guid: entry.id || entry.link?.href || '',
      title: entry.title?._ || entry.title || 'Untitled',
      company: this.extractCompany(entry),
      location: 'Remote',
      description: entry.content?._ || entry.summary?._ || '',
      link: entry.link?.href || entry.link || '',
      pubDate: entry.published || entry.updated || new Date().toISOString(),
      category: undefined,
    };
  }

  private extractCompany(item: any): string {
    // Try various common fields for company name
    return (
      item['dc:creator'] ||
      item.author?.name ||
      item.author ||
      item.company ||
      'Unknown Company'
    );
  }

  private extractLocation(item: any): string {
    // Try various common fields for location
    return (
      item.location ||
      item['job:location'] ||
      item.region ||
      'Remote'
    );
  }
}

export default new XMLParserService();
```

**`src/services/JobFetcherService.ts`:**
```typescript
import axios, { AxiosError } from 'axios';
import { FEED_SOURCES, FeedSource } from '../config/feedSources';
import XMLParserService from './XMLParserService';
import QueueService from './QueueService';
import ImportLog from '../models/ImportLog';
import RawJob from '../models/RawJob';
import logger from '../utils/logger';
import { generateBatchId } from '../utils/helpers';

export class JobFetcherService {
  private readonly timeout = 30000; // 30 seconds

  async fetchAllFeeds(): Promise<string> {
    const batchId = generateBatchId();
    logger.info(`🚀 Starting batch import: ${batchId}`);

    const fetchPromises = FEED_SOURCES.map((source) =>
      this.fetchFeed(source, batchId)
    );

    await Promise.allSettled(fetchPromises);

    logger.info(`✅ Batch import initiated: ${batchId}`);
    return batchId;
  }

  async fetchFeed(source: FeedSource, batchId: string): Promise<void> {
    const startTime = Date.now();
    
    // Create initial import log
    const importLog = await ImportLog.create({
      batchId,
      sourceUrl: source.url,
      status: 'processing',
      startedAt: new Date(),
    });

    try {
      logger.info(`📥 Fetching: ${source.name}`);

      const response = await axios.get(source.url, {
        timeout: this.timeout,
        headers: {
          'User-Agent': 'JobImporter/1.0',
          Accept: 'application/xml, application/rss+xml, text/xml',
        },
      });

      // Parse XML to JSON
      const jobs = await XMLParserService.parseXML(response.data);
      
      // Store raw data
      await RawJob.create({
        sourceUrl: source.url,
        rawData: response.data,
        batchId,
        fetchedAt: new Date(),
      });

      // Update log with fetched count
      importLog.totalFetched = jobs.length;
      await importLog.save();

      // Queue each job for processing
      for (const job of jobs) {
        await QueueService.addJobToQueue({
          job,
          sourceUrl: source.url,
          batchId,
          category: source.category,
          importLogId: importLog._id.toString(),
        });
      }

      logger.info(`✅ Queued ${jobs.length} jobs from: ${source.name}`);
    } catch (error) {
      const errorMessage = error instanceof AxiosError
        ? error.message
        : 'Unknown error';

      logger.error(`❌ Failed to fetch ${source.name}: ${errorMessage}`);

      importLog.status = 'failed';
      importLog.completedAt = new Date();
      importLog.duration = Date.now() - startTime;
      importLog.failures.push({
        jobGuid: 'FEED_FETCH',
        error: errorMessage,
        errorCode: 'NETWORK_ERROR',
        timestamp: new Date(),
        retryCount: 0,
      });
      await importLog.save();
    }
  }

  async fetchSpecificFeeds(sourceIds: string[]): Promise<string> {
    const batchId = generateBatchId();
    const sources = FEED_SOURCES.filter((s) => sourceIds.includes(s.id));

    for (const source of sources) {
      await this.fetchFeed(source, batchId);
    }

    return batchId;
  }
}

export default new JobFetcherService();
```

---

## ⚡ Phase 3: Queue System

### 3.1 Queue Configuration

**`src/config/queue.ts`:**
```typescript
import { Queue, QueueOptions } from 'bullmq';
import redisConnection from './redis';

const queueOptions: QueueOptions = {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: {
      age: 3600, // Keep completed jobs for 1 hour
      count: 1000,
    },
    removeOnFail: {
      age: 86400, // Keep failed jobs for 24 hours
    },
  },
};

export const jobImportQueue = new Queue('job-import', queueOptions);

export default jobImportQueue;
```

### 3.2 Queue Service

**`src/services/QueueService.ts`:**
```typescript
import { Job } from 'bullmq';
import { jobImportQueue } from '../config/queue';
import logger from '../utils/logger';

interface QueueJobData {
  job: {
    guid: string;
    title: string;
    company: string;
    location: string;
    description: string;
    link: string;
    pubDate: string;
    category?: string;
  };
  sourceUrl: string;
  batchId: string;
  category: string;
  importLogId: string;
}

export class QueueService {
  async addJobToQueue(data: QueueJobData): Promise<Job> {
    const job = await jobImportQueue.add('process-job', data, {
      jobId: `${data.batchId}-${data.job.guid}`,
    });

    return job;
  }

  async getQueueStatus() {
    const [waiting, active, completed, failed, delayed] = await Promise.all([
      jobImportQueue.getWaitingCount(),
      jobImportQueue.getActiveCount(),
      jobImportQueue.getCompletedCount(),
      jobImportQueue.getFailedCount(),
      jobImportQueue.getDelayedCount(),
    ]);

    return {
      queue: 'job-import',
      counts: { waiting, active, completed, failed, delayed },
    };
  }

  async pauseQueue(): Promise<void> {
    await jobImportQueue.pause();
    logger.info('Queue paused');
  }

  async resumeQueue(): Promise<void> {
    await jobImportQueue.resume();
    logger.info('Queue resumed');
  }

  async retryFailedJobs(): Promise<number> {
    const failed = await jobImportQueue.getFailed();
    let retriedCount = 0;

    for (const job of failed) {
      await job.retry();
      retriedCount++;
    }

    return retriedCount;
  }
}

export default new QueueService();
```

---

## 🔄 Phase 4: Job Processing

### 4.1 Worker Implementation

**`src/workers/jobImportWorker.ts`:**
```typescript
import { Worker, Job } from 'bullmq';
import redisConnection from '../config/redis';
import JobModel from '../models/Job';
import ImportLog from '../models/ImportLog';
import { jobValidator } from '../validators/jobValidator';
import logger from '../utils/logger';

interface JobData {
  job: {
    guid: string;
    title: string;
    company: string;
    location: string;
    description: string;
    link: string;
    pubDate: string;
    category?: string;
  };
  sourceUrl: string;
  batchId: string;
  category: string;
  importLogId: string;
}

async function processJob(job: Job<JobData>): Promise<void> {
  const { job: jobData, sourceUrl, batchId, category, importLogId } = job.data;

  try {
    // Validate job data
    const validationResult = jobValidator.safeParse(jobData);
    
    if (!validationResult.success) {
      throw {
        code: 'VALIDATION_ERROR',
        message: validationResult.error.message,
      };
    }

    // Upsert logic - insert or update
    const result = await JobModel.findOneAndUpdate(
      {
        guid: jobData.guid,
        sourceUrl: sourceUrl,
      },
      {
        $set: {
          title: jobData.title,
          company: jobData.company,
          location: jobData.location,
          description: jobData.description,
          applicationUrl: jobData.link,
          publishedAt: new Date(jobData.pubDate),
          category: category || jobData.category,
          isActive: true,
          importBatchId: batchId,
        },
        $setOnInsert: {
          guid: jobData.guid,
          sourceUrl: sourceUrl,
        },
      },
      {
        upsert: true,
        new: true,
        rawResult: true,
      }
    );

    // Update import log
    const isNew = result.lastErrorObject?.updatedExisting === false;
    await ImportLog.findByIdAndUpdate(importLogId, {
      $inc: {
        totalProcessed: 1,
        [isNew ? 'newJobs' : 'updatedJobs']: 1,
      },
    });

    logger.debug(`Processed job: ${jobData.title} (${isNew ? 'new' : 'updated'})`);
  } catch (error: any) {
    // Log failure
    await ImportLog.findByIdAndUpdate(importLogId, {
      $inc: {
        totalProcessed: 1,
        failedJobs: 1,
      },
      $push: {
        failures: {
          jobGuid: jobData.guid,
          error: error.message || 'Unknown error',
          errorCode: error.code || 'UNKNOWN',
          timestamp: new Date(),
          rawData: jobData,
          retryCount: job.attemptsMade,
        },
      },
    });

    throw error; // Rethrow to trigger retry
  }
}

export function startWorker(): Worker {
  const worker = new Worker('job-import', processJob, {
    connection: redisConnection,
    concurrency: parseInt(process.env.QUEUE_CONCURRENCY || '5'),
    limiter: {
      max: 100,
      duration: 60000, // Max 100 jobs per minute
    },
  });

  worker.on('completed', (job) => {
    logger.debug(`Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} failed:`, err.message);
  });

  worker.on('error', (err) => {
    logger.error('Worker error:', err);
  });

  logger.info('🔧 Worker started');
  return worker;
}
```

**`src/workers/index.ts`:**
```typescript
import 'dotenv/config';
import connectDatabase from '../config/database';
import { startWorker } from './jobImportWorker';
import logger from '../utils/logger';

async function main() {
  await connectDatabase();
  const worker = startWorker();

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down worker...');
    await worker.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  logger.error('Worker startup failed:', error);
  process.exit(1);
});
```

### 4.2 Cron Jobs

**`src/jobs/cronJobs.ts`:**
```typescript
import cron from 'node-cron';
import JobFetcherService from '../services/JobFetcherService';
import logger from '../utils/logger';

export function startCronJobs(): void {
  // Run every hour at minute 0
  cron.schedule('0 * * * *', async () => {
    logger.info('⏰ Cron: Starting scheduled job import...');
    
    try {
      const batchId = await JobFetcherService.fetchAllFeeds();
      logger.info(`✅ Cron: Import triggered with batch ID: ${batchId}`);
    } catch (error) {
      logger.error('❌ Cron: Job import failed:', error);
    }
  });

  // Health check every 5 minutes
  cron.schedule('*/5 * * * *', () => {
    logger.debug('💓 Cron: Health check');
  });

  logger.info('📅 Cron jobs scheduled');
}
```

### 4.3 Job Validator

**`src/validators/jobValidator.ts`:**
```typescript
import { z } from 'zod';

export const jobValidator = z.object({
  guid: z.string().min(1, 'GUID is required'),
  title: z.string().min(1, 'Title is required'),
  company: z.string().min(1, 'Company is required'),
  location: z.string().default('Remote'),
  description: z.string().min(1, 'Description is required'),
  link: z.string().url('Valid URL is required'),
  pubDate: z.string(),
  category: z.string().optional(),
});

export type ValidatedJob = z.infer<typeof jobValidator>;
```

---

## 🖥️ Phase 5: Frontend Dashboard

### 5.1 API Client

**`client/src/lib/api.ts`:**
```typescript
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const dashboardApi = {
  getStats: () => api.get('/dashboard/stats'),
  getRecentImports: (limit = 10) => api.get(`/dashboard/recent-imports?limit=${limit}`),
};

export const importLogsApi = {
  getAll: (params: { page?: number; limit?: number }) =>
    api.get('/import-logs', { params }),
  getById: (batchId: string) => api.get(`/import-logs/${batchId}`),
  getFailures: (batchId: string) => api.get(`/import-logs/${batchId}/failures`),
};

export const jobsApi = {
  getAll: (params: { page?: number; limit?: number; category?: string }) =>
    api.get('/jobs', { params }),
  search: (query: string) => api.get(`/jobs/search?q=${query}`),
  triggerImport: (sources?: string[]) =>
    api.post('/jobs/import/trigger', { sources }),
};

export const queueApi = {
  getStatus: () => api.get('/queue/status'),
  pause: () => api.post('/queue/pause'),
  resume: () => api.post('/queue/resume'),
  retryFailed: () => api.post('/queue/retry-failed'),
};

export default api;
```

### 5.2 Dashboard Page

**`client/src/app/dashboard/page.tsx`:**
```tsx
'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/lib/api';
import StatsCards from '@/components/dashboard/StatsCards';
import RecentImports from '@/components/dashboard/RecentImports';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentImports, setRecentImports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, importsRes] = await Promise.all([
          dashboardApi.getStats(),
          dashboardApi.getRecentImports(5),
        ]);
        setStats(statsRes.data.data);
        setRecentImports(importsRes.data.data.imports);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // Refresh every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return <div className="p-8">Loading...</div>;
  }

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Dashboard</h1>
      <StatsCards stats={stats} />
      <RecentImports imports={recentImports} />
    </div>
  );
}
```

### 5.3 Import History Page

**`client/src/app/import-history/page.tsx`:**
```tsx
'use client';

import { useEffect, useState } from 'react';
import { importLogsApi } from '@/lib/api';
import ImportTable from '@/components/import-history/ImportTable';
import Pagination from '@/components/ui/Pagination';

export default function ImportHistoryPage() {
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);

  const fetchLogs = async (page = 1) => {
    setLoading(true);
    try {
      const response = await importLogsApi.getAll({ page, limit: 10 });
      setLogs(response.data.data.logs);
      setPagination(response.data.data.pagination);
    } catch (error) {
      console.error('Failed to fetch import logs:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold mb-8">Import History</h1>
      <ImportTable logs={logs} loading={loading} />
      <Pagination
        pagination={pagination}
        onPageChange={(page) => fetchLogs(page)}
      />
    </div>
  );
}
```

---

## 🧪 Phase 6: Testing & Optimization

### 6.1 Test Structure

```bash
server/
├── src/
│   └── __tests__/
│       ├── services/
│       │   ├── XMLParserService.test.ts
│       │   └── JobFetcherService.test.ts
│       ├── workers/
│       │   └── jobImportWorker.test.ts
│       └── integration/
│           └── importFlow.test.ts
```

### 6.2 Sample Test

**`src/__tests__/services/XMLParserService.test.ts`:**
```typescript
import XMLParserService from '../../services/XMLParserService';

describe('XMLParserService', () => {
  const sampleRSS = `
    <?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0">
      <channel>
        <item>
          <guid>job-123</guid>
          <title>Software Engineer</title>
          <link>https://example.com/job/123</link>
          <description>Great job opportunity</description>
          <pubDate>Mon, 22 Jan 2026 10:00:00 GMT</pubDate>
        </item>
      </channel>
    </rss>
  `;

  it('should parse RSS feed correctly', async () => {
    const jobs = await XMLParserService.parseXML(sampleRSS);
    
    expect(jobs).toHaveLength(1);
    expect(jobs[0].guid).toBe('job-123');
    expect(jobs[0].title).toBe('Software Engineer');
  });

  it('should handle empty feed', async () => {
    const emptyRSS = '<rss><channel></channel></rss>';
    const jobs = await XMLParserService.parseXML(emptyRSS);
    
    expect(jobs).toHaveLength(0);
  });
});
```

### 6.3 Performance Optimization

1. **Database Indexes** - Already defined in models
2. **Connection Pooling** - Mongoose handles this
3. **Queue Batching** - Process jobs in batches if needed
4. **Caching** - Add Redis caching for frequently accessed data

### 6.4 Final Checks

- [ ] All environment variables documented
- [ ] Error handling in place
- [ ] Logging configured
- [ ] Tests passing
- [ ] Documentation complete
- [ ] Docker files ready
- [ ] README updated

---

*Implementation Guide Version: 1.0.0*  
*Last Updated: January 22, 2026*
