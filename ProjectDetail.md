# 🚀 Task: Scalable Job Importer with Queue Processing & History Tracking

## Objective
Design and build a scalable job import system that pulls data from an external API (multiple APIs providing lists of jobs), queues jobs using Redis, imports them into MongoDB using worker processes, and provides a screen to view Import History Tracking.

### Sample Screen: Import History
The screen should display the following columns:
* **FileName:** The URL of the feed.
* **Total:** The number of total jobs inserted for the feed.
* **New:** New records created.
* **Updated:** Records updated.
* **Failed:** Records failed for any reason (DB Error, validation error, etc.).

## Assessment Criteria
This assignment assesses you on:
* System design thinking.
* Problem-solving via DSA-style logic.
* Code structure and modularity.
* Documentation and communication skills.
* Ability to work end-to-end (optional Docker/Vercel deployment is a bonus).

---

## 📌 Key Functional Requirements

### 1. Job Source API Integration
* Build a service to fetch jobs from a real API.
* Store raw data into one MongoDB collection and run a **cron every 1 hour** to fetch the job and insert/update into MongoDB.
* **XML to JSON:** The API provides an XML response; you need to convert it into JSON.

**API Listing:**
* `https://jobicy.com/?feed=job_feed`
* `https://jobicy.com/?feed=job_feed&job_categories=smm&job_types=full-time`
* `https://jobicy.com/?feed=job_feed&job_categories=seller&job_types=full-time&search_region=france`
* `https://jobicy.com/?feed=job_feed&job_categories=design-multimedia`
* `https://jobicy.com/?feed=job_feed&job_categories=data-science`
* `https://jobicy.com/?feed=job_feed&job_categories=copywriting`
* `https://jobicy.com/?feed=job_feed&job_categories=business`
* `https://jobicy.com/?feed=job_feed&job_categories=management`
* `https://www.higheredjobs.com/rss/articleFeed.cfm`

### 2. Queue-Based Background Processing (using Redis)
* Use **Redis + Bull or BullMQ** to manage a background job queue.
* Process jobs in a worker system with configurable concurrency.
* Handle and log failures (e.g., invalid data, DB errors).

### 3. Import History Tracking
For each import run, log the following in a separate MongoDB collection named `import_logs`:
* `timestamp`
* `totalFetched`
* `totalImported`
* `newJobs`
* `updatedJobs`
* `failedJobs` (with reasons)

---

## ✅ Required Technologies
* **Frontend:** Next.js (Admin UI)
* **Backend:** Node.js (Express / Nest)
* **Database:** MongoDB (Mongoose)
* **Queue:** Bull or BullMQ
* **Queue Store:** Redis (local or Redis Cloud)

---

## 🏗 Architecture Requirements
* Choose your own tech stack – demonstrate your senior-level decision-making.
* **Ensure:**
    * Clear code separation and modular design.
    * Use of services, helpers, and middlewares (if applicable).
    * Scalable design thinking — can this evolve to microservices or plug in later?

---

## 📂 Expected Submission
Your GitHub repository should be structured as follows:

```text
/client                 // Frontend app (e.g., Next.js)
/server                 // Backend app (e.g., Node.js Express)
/README.md              // Setup, usage, and how to run tests
/docs/architecture.md   // System design explanation, decisions made