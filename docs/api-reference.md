# 📚 API Reference

Complete API documentation for the Scalable Job Importer system.

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Error Handling](#error-handling)
4. [Jobs API](#jobs-api)
5. [Import Logs API](#import-logs-api)
6. [Dashboard API](#dashboard-api)
7. [Queue API](#queue-api)

---

## 🔍 Overview

### Base URL

```
Development: http://localhost:5000/api/v1
Production:  https://your-domain.com/api/v1
```

### Request Headers

```http
Content-Type: application/json
Accept: application/json
```

### Response Format

All API responses follow this structure:

```json
{
  "success": true,
  "data": { ... },
  "message": "Optional message",
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "pages": 10
  }
}
```

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable error message",
    "details": { ... }
  }
}
```

---

## 🔐 Authentication

> **Note:** For this implementation, authentication is optional. If required, JWT-based authentication can be added.

```http
Authorization: Bearer <your-jwt-token>
```

---

## ⚠️ Error Handling

### HTTP Status Codes

| Code | Description |
|------|-------------|
| `200` | Success |
| `201` | Created |
| `400` | Bad Request - Invalid input |
| `401` | Unauthorized - Authentication required |
| `403` | Forbidden - Insufficient permissions |
| `404` | Not Found - Resource doesn't exist |
| `422` | Unprocessable Entity - Validation error |
| `429` | Too Many Requests - Rate limit exceeded |
| `500` | Internal Server Error |

### Error Codes

| Code | Description |
|------|-------------|
| `VALIDATION_ERROR` | Request validation failed |
| `NOT_FOUND` | Resource not found |
| `DUPLICATE_ENTRY` | Duplicate resource |
| `DB_ERROR` | Database operation failed |
| `QUEUE_ERROR` | Queue operation failed |
| `PARSE_ERROR` | XML/JSON parsing failed |
| `NETWORK_ERROR` | External API request failed |

---

## 📦 Jobs API

### List All Jobs

Get paginated list of all imported jobs.

```http
GET /api/v1/jobs
```

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page (max: 100) |
| `sortBy` | string | createdAt | Field to sort by |
| `sortOrder` | string | desc | Sort order (asc/desc) |
| `category` | string | - | Filter by category |
| `jobType` | string | - | Filter by job type |
| `isActive` | boolean | true | Filter active/inactive |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/jobs?page=1&limit=10&category=data-science"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "jobs": [
      {
        "_id": "64abc123def456789",
        "guid": "jobicy-12345",
        "sourceUrl": "https://jobicy.com/?feed=job_feed&job_categories=data-science",
        "title": "Senior Data Scientist",
        "company": "TechCorp Inc",
        "location": "Remote",
        "jobType": "full-time",
        "category": "data-science",
        "description": "We are looking for an experienced data scientist...",
        "salary": "$120,000 - $180,000",
        "applicationUrl": "https://techcorp.com/apply/12345",
        "publishedAt": "2026-01-20T10:00:00.000Z",
        "createdAt": "2026-01-20T12:00:00.000Z",
        "updatedAt": "2026-01-22T04:00:00.000Z",
        "isActive": true
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 150,
      "pages": 15
    }
  }
}
```

---

### Get Job by ID

Get a specific job by its ID.

```http
GET /api/v1/jobs/:id
```

#### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `id` | string | MongoDB ObjectId |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/jobs/64abc123def456789"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "job": {
      "_id": "64abc123def456789",
      "guid": "jobicy-12345",
      "sourceUrl": "https://jobicy.com/?feed=job_feed&job_categories=data-science",
      "title": "Senior Data Scientist",
      "company": "TechCorp Inc",
      "location": "Remote",
      "jobType": "full-time",
      "category": "data-science",
      "description": "We are looking for an experienced data scientist...",
      "salary": "$120,000 - $180,000",
      "applicationUrl": "https://techcorp.com/apply/12345",
      "publishedAt": "2026-01-20T10:00:00.000Z",
      "createdAt": "2026-01-20T12:00:00.000Z",
      "updatedAt": "2026-01-22T04:00:00.000Z",
      "isActive": true,
      "importBatchId": "batch_20260122_040000"
    }
  }
}
```

---

### Search Jobs

Search jobs with advanced filters.

```http
GET /api/v1/jobs/search
```

#### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `q` | string | Search query (title, company, description) |
| `category` | string | Job category |
| `jobType` | string | Job type (full-time, part-time, contract) |
| `location` | string | Location filter |
| `source` | string | Source URL filter |
| `fromDate` | string | Published after (ISO date) |
| `toDate` | string | Published before (ISO date) |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/jobs/search?q=python&category=data-science&jobType=full-time"
```

---

### Trigger Manual Import

Manually trigger the job import process.

```http
POST /api/v1/jobs/import/trigger
```

#### Request Body

```json
{
  "sources": ["jobicy-all", "jobicy-data-science"],  // Optional: specific sources
  "forceRefresh": false  // Optional: bypass cache
}
```

#### Example Request

```bash
curl -X POST "http://localhost:5000/api/v1/jobs/import/trigger" \
  -H "Content-Type: application/json" \
  -d '{"sources": ["jobicy-all"]}'
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "batchId": "batch_20260122_040000",
    "message": "Import triggered successfully",
    "sourcesQueued": 1,
    "estimatedTime": "2-5 minutes"
  }
}
```

---

### Delete Job (Soft Delete)

Soft delete a job by setting isActive to false.

```http
DELETE /api/v1/jobs/:id
```

#### Example Request

```bash
curl -X DELETE "http://localhost:5000/api/v1/jobs/64abc123def456789"
```

#### Example Response

```json
{
  "success": true,
  "message": "Job deactivated successfully"
}
```

---

## 📊 Import Logs API

### List Import History

Get paginated list of import history logs.

```http
GET /api/v1/import-logs
```

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `limit` | number | 10 | Items per page |
| `status` | string | - | Filter by status |
| `sourceUrl` | string | - | Filter by source URL |
| `fromDate` | string | - | Filter from date |
| `toDate` | string | - | Filter to date |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/import-logs?page=1&limit=10"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "_id": "65xyz789abc123456",
        "batchId": "batch_20260122_040000",
        "sourceUrl": "https://jobicy.com/?feed=job_feed",
        "totalFetched": 150,
        "totalProcessed": 148,
        "newJobs": 45,
        "updatedJobs": 100,
        "failedJobs": 3,
        "status": "completed",
        "startedAt": "2026-01-22T04:00:00.000Z",
        "completedAt": "2026-01-22T04:02:35.000Z",
        "duration": 155000
      },
      {
        "_id": "65xyz789abc123457",
        "batchId": "batch_20260122_040000",
        "sourceUrl": "https://jobicy.com/?feed=job_feed&job_categories=data-science",
        "totalFetched": 25,
        "totalProcessed": 25,
        "newJobs": 5,
        "updatedJobs": 20,
        "failedJobs": 0,
        "status": "completed",
        "startedAt": "2026-01-22T04:00:00.000Z",
        "completedAt": "2026-01-22T04:01:15.000Z",
        "duration": 75000
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 50,
      "pages": 5
    }
  }
}
```

---

### Get Import Log Details

Get detailed information about a specific import batch.

```http
GET /api/v1/import-logs/:batchId
```

#### Path Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `batchId` | string | Unique batch identifier |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/import-logs/batch_20260122_040000"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "batchId": "batch_20260122_040000",
    "sources": [
      {
        "sourceUrl": "https://jobicy.com/?feed=job_feed",
        "totalFetched": 150,
        "newJobs": 45,
        "updatedJobs": 100,
        "failedJobs": 5,
        "status": "completed",
        "duration": 155000
      }
    ],
    "summary": {
      "totalSources": 9,
      "totalFetched": 450,
      "totalNew": 85,
      "totalUpdated": 350,
      "totalFailed": 15
    },
    "startedAt": "2026-01-22T04:00:00.000Z",
    "completedAt": "2026-01-22T04:05:00.000Z",
    "totalDuration": 300000
  }
}
```

---

### Get Failure Details

Get detailed failure information for an import batch.

```http
GET /api/v1/import-logs/:batchId/failures
```

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Items per page |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/import-logs/batch_20260122_040000/failures"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "failures": [
      {
        "jobGuid": "jobicy-99999",
        "sourceUrl": "https://jobicy.com/?feed=job_feed",
        "error": "Required field 'title' is missing",
        "errorCode": "VALIDATION_ERROR",
        "timestamp": "2026-01-22T04:01:30.000Z",
        "retryCount": 3,
        "rawData": {
          "guid": "jobicy-99999",
          "company": "SomeCompany",
          "description": "..."
        }
      },
      {
        "jobGuid": "jobicy-88888",
        "sourceUrl": "https://jobicy.com/?feed=job_feed",
        "error": "Duplicate key error: guid already exists",
        "errorCode": "DB_ERROR",
        "timestamp": "2026-01-22T04:01:45.000Z",
        "retryCount": 1
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 5,
      "pages": 1
    }
  }
}
```

---

## 📈 Dashboard API

### Get Dashboard Statistics

Get overall system statistics.

```http
GET /api/v1/dashboard/stats
```

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/dashboard/stats"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "overview": {
      "totalJobs": 15420,
      "activeJobs": 14850,
      "totalSources": 9,
      "lastImportAt": "2026-01-22T04:00:00.000Z"
    },
    "today": {
      "newJobs": 125,
      "updatedJobs": 380,
      "failedJobs": 12,
      "importsRun": 24
    },
    "thisWeek": {
      "newJobs": 850,
      "updatedJobs": 2400,
      "failedJobs": 45,
      "importsRun": 168
    },
    "byCategory": [
      { "category": "data-science", "count": 2500 },
      { "category": "design", "count": 1800 },
      { "category": "business", "count": 1500 },
      { "category": "management", "count": 1200 },
      { "category": "copywriting", "count": 800 }
    ],
    "bySource": [
      { "source": "jobicy.com", "count": 14000 },
      { "source": "higheredjobs.com", "count": 1420 }
    ]
  }
}
```

---

### Get Recent Imports

Get the most recent import runs.

```http
GET /api/v1/dashboard/recent-imports
```

#### Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `limit` | number | 10 | Number of recent imports |

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/dashboard/recent-imports?limit=5"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "imports": [
      {
        "batchId": "batch_20260122_040000",
        "startedAt": "2026-01-22T04:00:00.000Z",
        "status": "completed",
        "totalNew": 85,
        "totalUpdated": 350,
        "totalFailed": 15,
        "duration": 300000
      },
      {
        "batchId": "batch_20260122_030000",
        "startedAt": "2026-01-22T03:00:00.000Z",
        "status": "completed",
        "totalNew": 72,
        "totalUpdated": 340,
        "totalFailed": 8,
        "duration": 285000
      }
    ]
  }
}
```

---

## 🔄 Queue API

### Get Queue Status

Get the current status of the job queue.

```http
GET /api/v1/queue/status
```

#### Example Request

```bash
curl -X GET "http://localhost:5000/api/v1/queue/status"
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "queue": "job-import",
    "status": "active",
    "counts": {
      "waiting": 25,
      "active": 5,
      "completed": 1520,
      "failed": 12,
      "delayed": 0,
      "paused": 0
    },
    "workers": {
      "active": 5,
      "idle": 0
    },
    "redis": {
      "connected": true,
      "memory": "15.5 MB"
    }
  }
}
```

---

### Pause Queue

Pause the job queue (admin operation).

```http
POST /api/v1/queue/pause
```

#### Example Response

```json
{
  "success": true,
  "message": "Queue paused successfully"
}
```

---

### Resume Queue

Resume the job queue (admin operation).

```http
POST /api/v1/queue/resume
```

#### Example Response

```json
{
  "success": true,
  "message": "Queue resumed successfully"
}
```

---

### Retry Failed Jobs

Retry all failed jobs in the queue.

```http
POST /api/v1/queue/retry-failed
```

#### Example Response

```json
{
  "success": true,
  "data": {
    "retriedCount": 12,
    "message": "12 failed jobs have been requeued"
  }
}
```

---

## 🔧 Webhooks (Optional)

### Import Complete Webhook

If configured, the system can send webhooks when imports complete.

#### Webhook Payload

```json
{
  "event": "import.completed",
  "timestamp": "2026-01-22T04:05:00.000Z",
  "data": {
    "batchId": "batch_20260122_040000",
    "totalNew": 85,
    "totalUpdated": 350,
    "totalFailed": 15,
    "duration": 300000
  }
}
```

---

## 📝 Rate Limiting

| Endpoint | Limit |
|----------|-------|
| `GET` endpoints | 100 requests/minute |
| `POST` endpoints | 20 requests/minute |
| Import trigger | 5 requests/hour |

---

## 🔒 Security Headers

All responses include:

```http
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
```

---

*API Version: 1.0.0*  
*Last Updated: January 22, 2026*
