# 🏗️ System Architecture Documentation

## Scalable Job Importer with Queue Processing & History Tracking

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [System Architecture](#system-architecture)
3. [Technology Stack](#technology-stack)
4. [Data Flow](#data-flow)
5. [Database Schema](#database-schema)
6. [Queue Architecture](#queue-architecture)
7. [API Endpoints](#api-endpoints)
8. [Folder Structure](#folder-structure)
9. [Cron Job Configuration](#cron-job-configuration)
10. [Error Handling Strategy](#error-handling-strategy)
11. [Scalability Considerations](#scalability-considerations)
12. [Deployment Guide](#deployment-guide)

---

## 🎯 Project Overview

### Objective
Build a **production-ready, scalable job import system** that:
- Fetches job listings from multiple external XML APIs
- Converts XML to JSON and queues jobs using Redis (Bull/BullMQ)
- Processes jobs with configurable concurrency using worker processes
- Imports/updates jobs into MongoDB with duplicate detection
- Tracks comprehensive import history with success/failure metrics
- Provides an Admin UI to monitor import operations

### Key Features
| Feature | Description |
|---------|-------------|
| **Multi-Source Integration** | Fetch jobs from 9+ external RSS/XML feeds |
| **XML to JSON Conversion** | Parse and transform XML job data |
| **Queue-Based Processing** | Background processing with Redis + BullMQ |
| **Smart Deduplication** | Detect new vs. updated jobs using unique identifiers |
| **Import History Tracking** | Detailed logs with success/failure metrics |
| **Admin Dashboard** | Next.js UI for monitoring and management |
| **Scheduled Automation** | Cron-based hourly job fetching |
| **Error Resilience** | Retry mechanisms and failure logging |

---

## 🏛️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              SYSTEM ARCHITECTURE                                 │
└─────────────────────────────────────────────────────────────────────────────────┘

┌─────────────────┐    ┌──────────────────────────────────────────────────────────┐
│  EXTERNAL APIs  │    │                      BACKEND SERVER                       │
│  ─────────────  │    │  ┌─────────────────────────────────────────────────────┐ │
│                 │    │  │                   API LAYER                          │ │
│  ┌───────────┐  │    │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │ │
│  │ Jobicy    │──┼────┼─▶│  │ Job Routes  │  │ Import Logs │  │ Dashboard   │  │ │
│  │ RSS Feeds │  │    │  │  │   /api/jobs │  │   /api/logs │  │  /api/stats │  │ │
│  └───────────┘  │    │  │  └─────────────┘  └─────────────┘  └─────────────┘  │ │
│                 │    │  └─────────────────────────────────────────────────────┘ │
│  ┌───────────┐  │    │                           │                              │
│  │HigherEd   │──┼────┼───────────────────────────┤                              │
│  │ Jobs RSS  │  │    │                           ▼                              │
│  └───────────┘  │    │  ┌─────────────────────────────────────────────────────┐ │
└─────────────────┘    │  │                 SERVICE LAYER                        │ │
                       │  │  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  │ │
                       │  │  │ JobFetcher  │  │ XMLParser   │  │ QueueService│  │ │
                       │  │  │  Service    │  │  Service    │  │             │  │ │
                       │  │  └─────────────┘  └─────────────┘  └─────────────┘  │ │
                       │  └─────────────────────────────────────────────────────┘ │
                       │                           │                              │
                       │                           ▼                              │
                       │  ┌─────────────────────────────────────────────────────┐ │
                       │  │                   CRON SCHEDULER                     │ │
                       │  │  ┌─────────────────────────────────────────────┐    │ │
                       │  │  │  node-cron: Runs every 1 hour              │    │ │
                       │  │  │  • Triggers job fetch from all sources     │    │ │
                       │  │  │  • Adds jobs to Redis queue                │    │ │
                       │  │  └─────────────────────────────────────────────┘    │ │
                       │  └─────────────────────────────────────────────────────┘ │
                       └───────────────────────────┬──────────────────────────────┘
                                                   │
                                                   ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                               MESSAGE QUEUE (REDIS)                              │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                         BullMQ Queue: "job-import"                         │ │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │ │
│  │  │ Job 1   │ │ Job 2   │ │ Job 3   │ │ Job 4   │ │ Job 5   │ │  ...    │  │ │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘ └─────────┘  │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────┬──────────────────────────────────┘
                                                │
                                                ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                              WORKER PROCESSES                                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐ │
│  │  Worker 1    │  │  Worker 2    │  │  Worker 3    │  │  Configurable        │ │
│  │  (Process)   │  │  (Process)   │  │  (Process)   │  │  Concurrency: N      │ │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────────────┘ │
│         │                 │                 │                                    │
│         └─────────────────┴─────────────────┴────────────────────────────────┐  │
│                                                                               │  │
│  ┌─────────────────────────────────────────────────────────────────────────┐ │  │
│  │  • Validate job data                                                    │ │  │
│  │  • Check for duplicates (upsert logic)                                  │ │  │
│  │  • Insert new / Update existing jobs                                    │ │  │
│  │  • Log success/failure to import_logs collection                        │ │  │
│  └─────────────────────────────────────────────────────────────────────────┘ │  │
└───────────────────────────────────────────────┬───────────────────────────────┘  │
                                                │                                   │
                                                ▼                                   │
┌──────────────────────────────────────────────────────────────────────────────────┐
│                                 MONGODB DATABASE                                 │
│  ┌────────────────────┐  ┌────────────────────┐  ┌────────────────────┐         │
│  │    raw_jobs        │  │      jobs          │  │   import_logs      │         │
│  │  (Original Data)   │  │  (Processed Data)  │  │  (History Tracking)│         │
│  └────────────────────┘  └────────────────────┘  └────────────────────┘         │
└──────────────────────────────────────────────────────────────────────────────────┘
                                                │
                                                ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                              FRONTEND (NEXT.JS)                                  │
│  ┌────────────────────────────────────────────────────────────────────────────┐ │
│  │                         Admin Dashboard                                     │ │
│  │  ┌──────────────┐  ┌──────────────────┐  ┌───────────────────────────────┐ │ │
│  │  │ Dashboard    │  │ Import History   │  │ Job Management                │ │ │
│  │  │ Overview     │  │ Logs Table       │  │ (View/Search Jobs)            │ │ │
│  │  └──────────────┘  └──────────────────┘  └───────────────────────────────┘ │ │
│  └────────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Technology Stack

### Core Technologies

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| **Frontend** | Next.js | 14.x | Admin UI with App Router |
| **Backend** | Node.js + Express | 20.x / 4.x | REST API Server |
| **Database** | MongoDB | 7.x | Primary data store |
| **ODM** | Mongoose | 8.x | MongoDB object modeling |
| **Queue** | BullMQ | 5.x | Job queue management |
| **Cache/Queue Store** | Redis | 7.x | Queue persistence |
| **Language** | TypeScript | 5.x | Type safety |

### Supporting Libraries

| Library | Purpose |
|---------|---------|
| `xml2js` | XML to JSON conversion |
| `axios` | HTTP client for API requests |
| `node-cron` | Scheduled task execution |
| `zod` | Schema validation |
| `winston` | Logging |
| `dotenv` | Environment configuration |
| `cors` | Cross-origin resource sharing |
| `helmet` | Security headers |

---

## 🔄 Data Flow

### Import Process Flow

```
1. CRON TRIGGER (Every 1 hour)
          │
          ▼
2. FETCH XML DATA
   • Loop through all feed URLs
   • Make HTTP GET requests
   • Receive XML responses
          │
          ▼
3. PARSE XML TO JSON
   • Use xml2js to convert
   • Extract job items array
   • Normalize data structure
          │
          ▼
4. STORE RAW DATA
   • Insert into `raw_jobs` collection
   • Preserve original data for auditing
          │
          ▼
5. QUEUE JOBS
   • For each job item:
     - Create BullMQ job
     - Add to "job-import" queue
     - Include source URL metadata
          │
          ▼
6. WORKER PROCESSING
   • Workers pick up queued jobs
   • Validate job data (required fields)
   • Generate unique job identifier (GUID)
          │
          ▼
7. UPSERT LOGIC
   • Query by unique identifier
   • IF exists → UPDATE existing record
   • IF new → INSERT new record
   • Handle validation/DB errors
          │
          ▼
8. LOG RESULTS
   • After batch completion:
     - Count: totalFetched
     - Count: newJobs
     - Count: updatedJobs
     - Count: failedJobs (with reasons)
   • Insert into `import_logs` collection
          │
          ▼
9. DASHBOARD UPDATE
   • Frontend fetches latest logs
   • Display in Import History table
```

---

## 📊 Database Schema

### Collection: `raw_jobs`

Stores the original fetched data for auditing and debugging.

```typescript
interface IRawJob {
  _id: ObjectId;
  sourceUrl: string;         // Feed URL
  rawData: object;           // Original parsed XML as JSON
  fetchedAt: Date;           // When it was fetched
  batchId: string;           // Unique batch identifier
}
```

### Collection: `jobs`

Processed and normalized job listings.

```typescript
interface IJob {
  _id: ObjectId;
  
  // Unique Identifier (for deduplication)
  guid: string;              // Unique job identifier from source
  sourceUrl: string;         // Which feed it came from
  
  // Job Details
  title: string;
  company: string;
  location: string;
  jobType: string;           // full-time, part-time, contract
  category: string;          // design, data-science, etc.
  description: string;
  salary?: string;
  applicationUrl: string;
  
  // Metadata
  publishedAt: Date;         // Original publish date
  createdAt: Date;           // First imported
  updatedAt: Date;           // Last updated
  
  // Status
  isActive: boolean;
  importBatchId: string;     // Which import batch added/updated this
}
```

**Indexes:**
```javascript
// Unique constraint for deduplication
{ guid: 1, sourceUrl: 1 } // Compound unique index

// Query optimization
{ category: 1 }
{ jobType: 1 }
{ createdAt: -1 }
{ isActive: 1 }
```

### Collection: `import_logs`

Comprehensive import history tracking.

```typescript
interface IImportLog {
  _id: ObjectId;
  
  // Identifiers
  batchId: string;           // Unique batch ID
  sourceUrl: string;         // Feed URL (FileName in UI)
  
  // Metrics
  totalFetched: number;      // Total jobs from API
  totalProcessed: number;    // Total attempted to process
  newJobs: number;           // New records created
  updatedJobs: number;       // Existing records updated
  failedJobs: number;        // Failed to process
  
  // Failure Details
  failures: Array<{
    jobGuid: string;
    error: string;
    errorCode: string;
    timestamp: Date;
  }>;
  
  // Timing
  startedAt: Date;
  completedAt: Date;
  duration: number;          // In milliseconds
  
  // Status
  status: 'pending' | 'processing' | 'completed' | 'failed';
}
```

---

## 📬 Queue Architecture

### BullMQ Configuration

```typescript
// Queue: job-import
const jobImportQueue = new Queue('job-import', {
  connection: {
    host: process.env.REDIS_HOST,
    port: parseInt(process.env.REDIS_PORT),
    password: process.env.REDIS_PASSWORD,
  },
  defaultJobOptions: {
    attempts: 3,                    // Retry failed jobs 3 times
    backoff: {
      type: 'exponential',
      delay: 1000,                  // Start with 1 second delay
    },
    removeOnComplete: {
      age: 3600,                    // Keep completed jobs for 1 hour
      count: 1000,                  // Keep max 1000 completed jobs
    },
    removeOnFail: {
      age: 86400,                   // Keep failed jobs for 24 hours
    },
  },
});
```

### Job Types

| Job Type | Description | Priority |
|----------|-------------|----------|
| `process-feed` | Process a single feed URL | Normal |
| `process-job` | Process individual job item | Normal |
| `cleanup` | Remove old/stale jobs | Low |

### Worker Configuration

```typescript
const worker = new Worker('job-import', processJob, {
  connection: redisConnection,
  concurrency: 5,              // Process 5 jobs simultaneously
  limiter: {
    max: 100,                  // Max 100 jobs per minute
    duration: 60000,
  },
});
```

---

## 🔌 API Endpoints

### Base URL: `/api/v1`

### Jobs API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/jobs` | List all jobs (paginated) |
| `GET` | `/jobs/:id` | Get job by ID |
| `GET` | `/jobs/search` | Search jobs with filters |
| `POST` | `/jobs/import/trigger` | Manually trigger import |
| `DELETE` | `/jobs/:id` | Soft delete a job |

### Import Logs API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/import-logs` | List import history (paginated) |
| `GET` | `/import-logs/:batchId` | Get specific import details |
| `GET` | `/import-logs/:batchId/failures` | Get failure details |

### Dashboard API

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/dashboard/stats` | Overall statistics |
| `GET` | `/dashboard/recent-imports` | Last 10 imports |
| `GET` | `/queue/status` | Queue health status |

### Request/Response Examples

#### GET `/api/v1/import-logs`

**Response:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "batchId": "batch_20260122_035400",
        "sourceUrl": "https://jobicy.com/?feed=job_feed",
        "totalFetched": 150,
        "newJobs": 45,
        "updatedJobs": 100,
        "failedJobs": 5,
        "status": "completed",
        "completedAt": "2026-01-22T04:00:00.000Z",
        "duration": 35000
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 100,
      "pages": 10
    }
  }
}
```

---

## 📁 Folder Structure

```
/FreeLancing
├── /client                          # Next.js Frontend
│   ├── /src
│   │   ├── /app                     # App Router pages
│   │   │   ├── /dashboard
│   │   │   │   └── page.tsx         # Dashboard overview
│   │   │   ├── /import-history
│   │   │   │   └── page.tsx         # Import logs table
│   │   │   ├── /jobs
│   │   │   │   └── page.tsx         # Job listings
│   │   │   ├── layout.tsx           # Root layout
│   │   │   └── page.tsx             # Home/redirect
│   │   │
│   │   ├── /components
│   │   │   ├── /ui                  # Reusable UI components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Table.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Badge.tsx
│   │   │   │   └── Pagination.tsx
│   │   │   ├── /dashboard
│   │   │   │   ├── StatsCards.tsx
│   │   │   │   └── RecentImports.tsx
│   │   │   ├── /import-history
│   │   │   │   ├── ImportTable.tsx
│   │   │   │   └── FailureModal.tsx
│   │   │   └── Sidebar.tsx
│   │   │
│   │   ├── /lib
│   │   │   ├── api.ts               # API client
│   │   │   └── utils.ts             # Utility functions
│   │   │
│   │   └── /styles
│   │       └── globals.css          # Global styles
│   │
│   ├── package.json
│   ├── tsconfig.json
│   └── next.config.js
│
├── /server                          # Node.js Backend
│   ├── /src
│   │   ├── /config
│   │   │   ├── database.ts          # MongoDB connection
│   │   │   ├── redis.ts             # Redis connection
│   │   │   ├── queue.ts             # BullMQ setup
│   │   │   └── feedSources.ts       # Feed URLs configuration
│   │   │
│   │   ├── /models
│   │   │   ├── Job.ts               # Job schema
│   │   │   ├── RawJob.ts            # Raw job schema
│   │   │   └── ImportLog.ts         # Import log schema
│   │   │
│   │   ├── /services
│   │   │   ├── JobFetcherService.ts # Fetch from APIs
│   │   │   ├── XMLParserService.ts  # XML to JSON
│   │   │   ├── QueueService.ts      # Queue operations
│   │   │   └── ImportLogService.ts  # Logging operations
│   │   │
│   │   ├── /workers
│   │   │   ├── jobImportWorker.ts   # Process queued jobs
│   │   │   └── index.ts             # Worker entry point
│   │   │
│   │   ├── /jobs
│   │   │   └── cronJobs.ts          # Scheduled tasks
│   │   │
│   │   ├── /routes
│   │   │   ├── jobRoutes.ts
│   │   │   ├── importLogRoutes.ts
│   │   │   └── dashboardRoutes.ts
│   │   │
│   │   ├── /controllers
│   │   │   ├── jobController.ts
│   │   │   ├── importLogController.ts
│   │   │   └── dashboardController.ts
│   │   │
│   │   ├── /middlewares
│   │   │   ├── errorHandler.ts      # Global error handling
│   │   │   ├── requestLogger.ts     # Request logging
│   │   │   └── validateRequest.ts   # Request validation
│   │   │
│   │   ├── /utils
│   │   │   ├── logger.ts            # Winston logger
│   │   │   ├── helpers.ts           # Utility functions
│   │   │   └── constants.ts         # App constants
│   │   │
│   │   ├── /types
│   │   │   ├── job.types.ts
│   │   │   ├── importLog.types.ts
│   │   │   └── queue.types.ts
│   │   │
│   │   ├── /validators
│   │   │   └── jobValidator.ts      # Zod schemas
│   │   │
│   │   └── app.ts                   # Express app setup
│   │
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── /docs
│   ├── architecture.md              # This file
│   ├── api-reference.md             # API documentation
│   └── deployment.md                # Deployment guide
│
├── docker-compose.yml               # Docker orchestration
├── Dockerfile.client                # Frontend container
├── Dockerfile.server                # Backend container
├── README.md                        # Project overview
└── .gitignore
```

---

## ⏰ Cron Job Configuration

### Feed Sources Configuration

```typescript
// /server/src/config/feedSources.ts

export const FEED_SOURCES = [
  {
    id: 'jobicy-all',
    url: 'https://jobicy.com/?feed=job_feed',
    name: 'Jobicy - All Jobs',
    category: 'general',
  },
  {
    id: 'jobicy-smm',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time',
    name: 'Jobicy - Social Media Marketing',
    category: 'smm',
  },
  {
    id: 'jobicy-seller-france',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france',
    name: 'Jobicy - Sales (France)',
    category: 'sales',
  },
  {
    id: 'jobicy-design',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=design-multimedia',
    name: 'Jobicy - Design & Multimedia',
    category: 'design',
  },
  {
    id: 'jobicy-data-science',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=data-science',
    name: 'Jobicy - Data Science',
    category: 'data-science',
  },
  {
    id: 'jobicy-copywriting',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=copywriting',
    name: 'Jobicy - Copywriting',
    category: 'copywriting',
  },
  {
    id: 'jobicy-business',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=business',
    name: 'Jobicy - Business',
    category: 'business',
  },
  {
    id: 'jobicy-management',
    url: 'https://jobicy.com/?feed=job_feed&job_categories=management',
    name: 'Jobicy - Management',
    category: 'management',
  },
  {
    id: 'higheredjobs',
    url: 'https://www.higheredjobs.com/rss/articleFeed.cfm',
    name: 'HigherEdJobs - Articles',
    category: 'education',
  },
];
```

### Cron Schedule

```typescript
// /server/src/jobs/cronJobs.ts

import cron from 'node-cron';
import { JobFetcherService } from '../services/JobFetcherService';

// Run every hour at minute 0
cron.schedule('0 * * * *', async () => {
  console.log('🕐 Starting scheduled job import...');
  
  const fetcher = new JobFetcherService();
  await fetcher.fetchAllFeeds();
  
  console.log('✅ Scheduled job import completed');
});

// Run cleanup daily at 2 AM
cron.schedule('0 2 * * *', async () => {
  console.log('🧹 Starting daily cleanup...');
  // Remove jobs older than 30 days, etc.
});
```

---

## ⚠️ Error Handling Strategy

### Error Categories

| Category | Examples | Action |
|----------|----------|--------|
| **Network Errors** | API timeout, connection refused | Retry with backoff |
| **Parse Errors** | Invalid XML, missing fields | Log and skip item |
| **Validation Errors** | Required field missing | Log in failure array |
| **Database Errors** | Duplicate key, connection lost | Retry or fail batch |

### Error Logging Structure

```typescript
interface IFailureRecord {
  jobGuid: string;
  sourceUrl: string;
  error: string;
  errorCode: 'VALIDATION_ERROR' | 'DB_ERROR' | 'PARSE_ERROR' | 'UNKNOWN';
  rawData?: object;
  timestamp: Date;
  retryCount: number;
}
```

### Retry Strategy

```typescript
// BullMQ retry configuration
{
  attempts: 3,
  backoff: {
    type: 'exponential',
    delay: 1000,  // 1s, 2s, 4s
  },
}
```

---

## 📈 Scalability Considerations

### Horizontal Scaling

1. **Multiple Worker Instances**
   - Run multiple worker processes
   - Each worker competes for jobs from Redis queue
   - Configurable concurrency per worker

2. **Database Optimization**
   - Proper indexing on frequently queried fields
   - Read replicas for dashboard queries
   - Connection pooling

3. **Queue Partitioning**
   - Separate queues for different feed sources
   - Priority queues for critical sources

### Microservices Evolution Path

```
Current (Monolith)              Future (Microservices)
─────────────────              ──────────────────────
                               
┌─────────────────┐            ┌─────────────────┐
│  Single Server  │   ──▶      │  API Gateway    │
│  - API          │            └────────┬────────┘
│  - Workers      │                     │
│  - Cron         │            ┌────────┴────────┐
└─────────────────┘            │                 │
                        ┌──────┴──────┐  ┌───────┴──────┐
                        │ Job Service │  │ Import Svc   │
                        └─────────────┘  └──────────────┘
```

---

## 🚀 Deployment Guide

### Local Development

```bash
# 1. Clone repository
git clone <repo-url>
cd FreeLancing

# 2. Start infrastructure (Redis, MongoDB)
docker-compose up -d redis mongodb

# 3. Setup backend
cd server
npm install
cp .env.example .env
# Edit .env with your configuration
npm run dev

# 4. Setup frontend (new terminal)
cd client
npm install
npm run dev
```

### Environment Variables

```env
# Server (.env)
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/job-importer

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Queue
QUEUE_CONCURRENCY=5

# Client URL (for CORS)
CLIENT_URL=http://localhost:3000
```

### Docker Deployment

```yaml
# docker-compose.yml
version: '3.8'

services:
  mongodb:
    image: mongo:7
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  server:
    build:
      context: ./server
      dockerfile: Dockerfile
    ports:
      - "5000:5000"
    environment:
      - NODE_ENV=production
      - MONGODB_URI=mongodb://mongodb:27017/job-importer
      - REDIS_HOST=redis
    depends_on:
      - mongodb
      - redis

  client:
    build:
      context: ./client
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    depends_on:
      - server

volumes:
  mongodb_data:
  redis_data:
```

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Configure proper MongoDB connection string (Atlas recommended)
- [ ] Use Redis Cloud or managed Redis
- [ ] Set up health check endpoints
- [ ] Configure logging (CloudWatch, Loggly, etc.)
- [ ] Set up monitoring (PM2, New Relic)
- [ ] Enable rate limiting
- [ ] Configure HTTPS/SSL
- [ ] Set up CI/CD pipeline

---

## 📝 Decision Log

| Decision | Rationale |
|----------|-----------|
| **BullMQ over Bull** | Better TypeScript support, more active development |
| **Mongoose over native driver** | Schema validation, middleware, easier queries |
| **Hourly cron schedule** | Balance between freshness and API rate limits |
| **Separate raw_jobs collection** | Audit trail, debugging, potential reprocessing |
| **Express over NestJS** | Simpler for this scope, faster development |
| **Compound unique index** | Handles same job appearing in multiple feeds |

---

*Documentation Version: 1.0.0*  
*Last Updated: January 22, 2026*
