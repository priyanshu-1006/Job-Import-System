# 🚀 Scalable Job Importer

A production-ready, scalable job import system that fetches job listings from multiple external APIs, processes them via Redis queues, and provides comprehensive import tracking through an Admin Dashboard.

![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?logo=typescript)
![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![Node.js](https://img.shields.io/badge/Node.js-20-green?logo=node.js)
![MongoDB](https://img.shields.io/badge/MongoDB-7.0-green?logo=mongodb)
![Redis](https://img.shields.io/badge/Redis-7.0-red?logo=redis)

---

## ✨ Features

- 🔄 **Multi-Source Integration** - Fetch jobs from 9+ external RSS/XML feeds
- 📝 **XML to JSON Conversion** - Automatic parsing and transformation
- ⚡ **Queue-Based Processing** - Background processing with Redis + BullMQ
- 🔍 **Smart Deduplication** - Detect new vs. updated jobs automatically
- 📊 **Import History Tracking** - Detailed logs with success/failure metrics
- 🖥️ **Admin Dashboard** - Next.js UI for monitoring and management
- ⏰ **Scheduled Automation** - Cron-based hourly job fetching
- 🛡️ **Error Resilience** - Retry mechanisms and comprehensive failure logging
- 🔒 **Rate Limiting** - API protection against abuse
- 🔐 **Authentication** - JWT-based auth with Role-Based Access Control (RBAC)
- 📚 **Swagger Documentation** - Interactive API docs at `/api-docs`
- 📥 **Export Functionality** - Download jobs in CSV/JSON formats
- 🏥 **Health Checks** - Detailed system health monitoring for K8s

---

## 🏗️ Architecture

```
┌──────────────┐     ┌─────────────────────────┐     ┌──────────────┐
│  External    │     │      Backend Server     │     │   Frontend   │
│  Job APIs    │────▶│  Express + BullMQ       │◀───▶│   Next.js    │
│  (XML Feeds) │     │  Workers                │     │   Dashboard  │
└──────────────┘     └───────────┬─────────────┘     └──────────────┘
                                 │
                     ┌───────────┴───────────┐
                     ▼                       ▼
              ┌──────────────┐       ┌──────────────┐
              │    Redis     │       │   MongoDB    │
              │   (Queue)    │       │  (Database)  │
              └──────────────┘       └──────────────┘
```

---

## 📁 Project Structure

```
/FreeLancing
├── /client                 # Next.js Frontend (Admin UI)
├── /server                 # Node.js Backend (Express + Workers)
├── /docs                   # Documentation
│   └── architecture.md     # System design explanation
├── docker-compose.yml      # Docker orchestration
└── README.md               # This file
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ 
- **MongoDB** 6+ (local or Atlas)
- **Redis** 6+ (local or Redis Cloud)
- **npm** or **yarn**

### 1. Clone the Repository

```bash
git clone <your-repo-url>
cd FreeLancing
```

### 2. Start Infrastructure (Docker)

```bash
# Start MongoDB and Redis
docker-compose up -d mongodb redis
```

**Or use cloud services:**
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (Free tier available)
- [Redis Cloud](https://redis.com/try-free/) (Free tier available)

### 3. Setup Backend

```bash
cd server

# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your configuration
# MONGODB_URI=mongodb://localhost:27017/job-importer
# REDIS_HOST=localhost
# REDIS_PORT=6379

# Run development server
npm run dev
```

### 4. Setup Frontend

```bash
cd client

# Install dependencies
npm install

# Run development server
npm run dev
```

### 5. Access the Application

- **Frontend Dashboard:** http://localhost:3000
- **Backend API:** http://localhost:5000

---

## ⚙️ Configuration

### Environment Variables

#### Backend (`/server/.env`)

```env
# Application
NODE_ENV=development
PORT=5000

# MongoDB
MONGODB_URI=mongodb://localhost:27017/job-importer

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Queue Settings
QUEUE_CONCURRENCY=5
QUEUE_MAX_RETRIES=3

# Frontend URL (CORS)
CLIENT_URL=http://localhost:3000
```

#### Frontend (`/client/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
```

---

## 📡 API Endpoints

### Jobs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/jobs` | List all jobs (paginated) |
| `GET` | `/api/v1/jobs/:id` | Get job by ID |
| `GET` | `/api/v1/jobs/search` | Search jobs with filters |
| `POST` | `/api/v1/jobs/import/trigger` | Manually trigger import |

### Import Logs

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/import-logs` | List import history |
| `GET` | `/api/v1/import-logs/:batchId` | Get specific import details |
| `GET` | `/api/v1/import-logs/:batchId/failures` | Get failure details |

### Dashboard & Queue

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/dashboard/stats` | Overall statistics |
| `GET` | `/api/v1/queue/status` | Queue health status |
| `POST` | `/api/v1/queue/pause` | Pause the queue |
| `POST` | `/api/v1/queue/resume` | Resume the queue |
| `POST` | `/api/v1/queue/retry-failed` | Retry failed jobs |

### Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/v1/export/jobs/csv` | Export jobs as CSV |
| `GET` | `/api/v1/export/jobs/json` | Export jobs as JSON |

### Health Checks

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Basic health check |
| `GET` | `/health/detailed` | Detailed health with DB/Redis status |
| `GET` | `/health/ready` | Kubernetes readiness probe |
| `GET` | `/health/live` | Kubernetes liveness probe |
| `GET` | `/api-docs` | Swagger API documentation |

---

## 📊 Import History Screen

The Import History screen displays:

| Column | Description |
|--------|-------------|
| **FileName** | The URL of the feed |
| **Total** | Total jobs fetched from the feed |
| **New** | New records created |
| **Updated** | Existing records updated |
| **Failed** | Records that failed (with reasons) |
| **Status** | Processing status |
| **Duration** | Time taken for import |

---

## 🔄 Job Sources

The system fetches from the following APIs:

| Source | Category |
|--------|----------|
| `jobicy.com/?feed=job_feed` | All Jobs |
| `jobicy.com/?feed=job_feed&job_categories=smm` | Social Media Marketing |
| `jobicy.com/?feed=job_feed&job_categories=design-multimedia` | Design & Multimedia |
| `jobicy.com/?feed=job_feed&job_categories=data-science` | Data Science |
| `jobicy.com/?feed=job_feed&job_categories=copywriting` | Copywriting |
| `jobicy.com/?feed=job_feed&job_categories=business` | Business |
| `jobicy.com/?feed=job_feed&job_categories=management` | Management |
| `higheredjobs.com/rss/articleFeed.cfm` | Higher Education |

---

## 🐳 Docker Deployment

### Full Stack Deployment

```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop all services
docker-compose down
```

### Service URLs (Docker)

- Frontend: http://localhost:3000
- Backend: http://localhost:5000
- MongoDB: localhost:27017
- Redis: localhost:6379

---

## 🧪 Running Tests

```bash
# Backend tests
cd server
npm test

# Frontend tests
cd client
npm test
```

---

## 📈 Monitoring

### Queue Dashboard

Access BullMQ dashboard at: http://localhost:5000/admin/queues

### Health Check

```bash
curl http://localhost:5000/health
```

---

## 🛠️ Development

### Available Scripts

#### Backend (`/server`)

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run start     # Start production server
npm run lint      # Run ESLint
npm run worker    # Start worker process only
```

#### Frontend (`/client`)

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run start     # Start production server
npm run lint      # Run ESLint
```

---

## 📝 Documentation

- [System Architecture](./docs/architecture.md) - Detailed system design
- [API Reference](./docs/api-reference.md) - Complete API documentation
- [Deployment Guide](./docs/deployment.md) - Production deployment

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 👨‍💻 Author

**Your Name**

---

*Built with ❤️ using Next.js, Node.js, MongoDB, Redis, and BullMQ*
