# 🚀 Deployment Guide

Complete guide for deploying the Scalable Job Importer system to various environments.

---

## 📋 Table of Contents

1. [Prerequisites](#prerequisites)
2. [Local Development](#local-development)
3. [Docker Deployment](#docker-deployment)
4. [Cloud Deployment](#cloud-deployment)
   - [Vercel (Frontend)](#vercel-frontend)
   - [Railway/Render (Backend)](#railwayrender-backend)
   - [MongoDB Atlas](#mongodb-atlas)
   - [Redis Cloud](#redis-cloud)
5. [Production Checklist](#production-checklist)
6. [Monitoring & Logging](#monitoring--logging)
7. [Troubleshooting](#troubleshooting)

---

## ✅ Prerequisites

### Required Software

| Software | Minimum Version | Purpose |
|----------|-----------------|---------|
| Node.js | 18.x LTS | Runtime environment |
| npm | 9.x | Package management |
| Docker | 24.x | Containerization |
| Docker Compose | 2.x | Container orchestration |
| Git | 2.x | Version control |

### Cloud Accounts (for production)

- [Vercel](https://vercel.com) - Frontend hosting (free tier)
- [Railway](https://railway.app) or [Render](https://render.com) - Backend hosting
- [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) - Database (free tier)
- [Redis Cloud](https://redis.com/try-free/) - Queue storage (free tier)

---

## 💻 Local Development

### Step 1: Clone Repository

```bash
git clone <your-repo-url>
cd FreeLancing
```

### Step 2: Start Infrastructure

**Option A: Using Docker (Recommended)**

```bash
# Create docker-compose.dev.yml
docker-compose -f docker-compose.dev.yml up -d
```

**Option B: Local Installation**

```bash
# Install MongoDB Community Edition
# https://www.mongodb.com/docs/manual/installation/

# Install Redis
# Windows: Use WSL2 or Docker
# macOS: brew install redis
# Linux: sudo apt install redis-server

# Start services
mongod --dbpath /path/to/data
redis-server
```

### Step 3: Setup Backend

```bash
cd server

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env file
code .env
```

**Update `.env` file:**

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://localhost:27017/job-importer
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

QUEUE_CONCURRENCY=5
CLIENT_URL=http://localhost:3000
```

```bash
# Run database migrations/seeds (if any)
npm run db:setup

# Start development server
npm run dev
```

### Step 4: Setup Frontend

```bash
cd client

# Install dependencies
npm install

# Create environment file
echo "NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1" > .env.local

# Start development server
npm run dev
```

### Step 5: Access Application

- **Frontend:** http://localhost:3000
- **Backend API:** http://localhost:5000
- **API Docs:** http://localhost:5000/api-docs (if Swagger enabled)

---

## 🐳 Docker Deployment

### docker-compose.yml

```yaml
version: '3.8'

services:
  # MongoDB Database
  mongodb:
    image: mongo:7
    container_name: job-importer-mongodb
    restart: unless-stopped
    ports:
      - "27017:27017"
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: ${MONGO_PASSWORD:-password123}
      MONGO_INITDB_DATABASE: job-importer
    volumes:
      - mongodb_data:/data/db
      - ./docker/mongo-init.js:/docker-entrypoint-initdb.d/init.js:ro
    healthcheck:
      test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/test --quiet
      interval: 10s
      timeout: 5s
      retries: 5

  # Redis Queue Store
  redis:
    image: redis:7-alpine
    container_name: job-importer-redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    command: redis-server --appendonly yes --requirepass ${REDIS_PASSWORD:-redis123}
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  # Backend Server
  server:
    build:
      context: ./server
      dockerfile: Dockerfile
    container_name: job-importer-server
    restart: unless-stopped
    ports:
      - "5000:5000"
    environment:
      NODE_ENV: production
      PORT: 5000
      MONGODB_URI: mongodb://admin:${MONGO_PASSWORD:-password123}@mongodb:27017/job-importer?authSource=admin
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_PASSWORD: ${REDIS_PASSWORD:-redis123}
      QUEUE_CONCURRENCY: 5
      CLIENT_URL: http://localhost:3000
    depends_on:
      mongodb:
        condition: service_healthy
      redis:
        condition: service_healthy
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:5000/health"]
      interval: 30s
      timeout: 10s
      retries: 3

  # Worker Process (separate container for scaling)
  worker:
    build:
      context: ./server
      dockerfile: Dockerfile.worker
    container_name: job-importer-worker
    restart: unless-stopped
    environment:
      NODE_ENV: production
      MONGODB_URI: mongodb://admin:${MONGO_PASSWORD:-password123}@mongodb:27017/job-importer?authSource=admin
      REDIS_HOST: redis
      REDIS_PORT: 6379
      REDIS_PASSWORD: ${REDIS_PASSWORD:-redis123}
      QUEUE_CONCURRENCY: 5
    depends_on:
      - server
    deploy:
      replicas: 2  # Run 2 worker instances

  # Frontend
  client:
    build:
      context: ./client
      dockerfile: Dockerfile
    container_name: job-importer-client
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      NEXT_PUBLIC_API_URL: http://localhost:5000/api/v1
    depends_on:
      - server

volumes:
  mongodb_data:
  redis_data:

networks:
  default:
    name: job-importer-network
```

### Backend Dockerfile (`/server/Dockerfile`)

```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

# Copy built files
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/package*.json ./

# Create non-root user
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

EXPOSE 5000

CMD ["node", "dist/app.js"]
```

### Frontend Dockerfile (`/client/Dockerfile`)

```dockerfile
# Build stage
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Build arguments for environment variables
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL

RUN npm run build

# Production stage
FROM node:20-alpine AS production

WORKDIR /app

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public

RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

USER nodejs

EXPOSE 3000

ENV PORT 3000
ENV HOSTNAME "0.0.0.0"

CMD ["node", "server.js"]
```

### Deployment Commands

```bash
# Build and start all services
docker-compose up -d --build

# View logs
docker-compose logs -f

# Scale workers
docker-compose up -d --scale worker=3

# Stop all services
docker-compose down

# Remove volumes (WARNING: deletes data)
docker-compose down -v
```

---

## ☁️ Cloud Deployment

### Vercel (Frontend)

1. **Connect Repository**
   - Go to [Vercel Dashboard](https://vercel.com/dashboard)
   - Click "Add New Project"
   - Import your Git repository

2. **Configure Build Settings**
   ```
   Framework Preset: Next.js
   Root Directory: client
   Build Command: npm run build
   Output Directory: .next
   ```

3. **Set Environment Variables**
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app/api/v1
   ```

4. **Deploy**
   - Click "Deploy"
   - Vercel will automatically deploy on each push

### Railway/Render (Backend)

#### Railway

1. **Create New Project**
   - Go to [Railway Dashboard](https://railway.app/dashboard)
   - Click "New Project" → "Deploy from GitHub repo"

2. **Add Services**
   ```bash
   # Add MongoDB
   Railway → Add → Database → MongoDB
   
   # Add Redis
   Railway → Add → Database → Redis
   ```

3. **Configure Backend Service**
   ```
   Root Directory: server
   Build Command: npm run build
   Start Command: npm run start
   ```

4. **Set Environment Variables**
   ```env
   NODE_ENV=production
   PORT=5000
   MONGODB_URI=${{MongoDB.MONGO_URL}}
   REDIS_HOST=${{Redis.REDISHOST}}
   REDIS_PORT=${{Redis.REDISPORT}}
   REDIS_PASSWORD=${{Redis.REDISPASSWORD}}
   QUEUE_CONCURRENCY=5
   CLIENT_URL=https://your-frontend.vercel.app
   ```

#### Render

1. **Create Web Service**
   - Go to [Render Dashboard](https://dashboard.render.com)
   - New → Web Service → Connect Repository

2. **Configure Service**
   ```
   Name: job-importer-api
   Region: Oregon (US West)
   Branch: main
   Root Directory: server
   Runtime: Node
   Build Command: npm install && npm run build
   Start Command: npm run start
   ```

3. **Add Environment Variables** (same as Railway)

### MongoDB Atlas

1. **Create Cluster**
   - Go to [MongoDB Atlas](https://cloud.mongodb.com)
   - Create Free Tier Cluster (M0)
   - Choose region close to your backend

2. **Configure Network Access**
   - IP Access List → Add IP Address
   - For Railway/Render: Add `0.0.0.0/0` (or specific IPs)

3. **Create Database User**
   - Database Access → Add New Database User
   - Username: `job-importer-app`
   - Password: Generate secure password
   - Role: `readWrite` on `job-importer` database

4. **Get Connection String**
   ```
   mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/job-importer?retryWrites=true&w=majority
   ```

### Redis Cloud

1. **Create Database**
   - Go to [Redis Cloud](https://redis.com/try-free/)
   - Create Free Database (30MB)

2. **Get Connection Details**
   ```
   Host: redis-12345.c123.us-east-1-2.ec2.cloud.redislabs.com
   Port: 12345
   Password: your-redis-password
   ```

3. **Connection String**
   ```
   REDIS_HOST=redis-12345.c123.us-east-1-2.ec2.cloud.redislabs.com
   REDIS_PORT=12345
   REDIS_PASSWORD=your-redis-password
   ```

---

## ✅ Production Checklist

### Security

- [ ] Set `NODE_ENV=production`
- [ ] Use strong passwords for all services
- [ ] Enable HTTPS/SSL on all endpoints
- [ ] Configure CORS properly (restrict to frontend domain)
- [ ] Enable rate limiting
- [ ] Remove debug endpoints
- [ ] Enable helmet security headers
- [ ] Validate and sanitize all inputs

### Performance

- [ ] Enable MongoDB indexes
- [ ] Configure connection pooling
- [ ] Set appropriate queue concurrency
- [ ] Enable gzip compression
- [ ] Configure caching headers
- [ ] Optimize worker processes

### Reliability

- [ ] Set up health check endpoints
- [ ] Configure automatic restarts
- [ ] Set up database backups
- [ ] Configure error alerting
- [ ] Set up log aggregation

### Monitoring

- [ ] Set up application monitoring (PM2, New Relic)
- [ ] Configure log management (Winston, LogDNA)
- [ ] Set up uptime monitoring (UptimeRobot)
- [ ] Create alerting rules

---

## 📊 Monitoring & Logging

### PM2 (Process Manager)

```bash
# Install PM2
npm install -g pm2

# Start application
pm2 start dist/app.js --name job-importer-api

# Start workers
pm2 start dist/workers/index.js --name job-importer-worker -i 2

# Monitor
pm2 monit

# View logs
pm2 logs

# Save configuration
pm2 save
pm2 startup
```

### ecosystem.config.js

```javascript
module.exports = {
  apps: [
    {
      name: 'job-importer-api',
      script: 'dist/app.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env_production: {
        NODE_ENV: 'production',
      },
    },
    {
      name: 'job-importer-worker',
      script: 'dist/workers/index.js',
      instances: 2,
      autorestart: true,
      watch: false,
      max_memory_restart: '500M',
      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
};
```

### Winston Logger Configuration

```typescript
// /server/src/utils/logger.ts
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'job-importer' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

export default logger;
```

---

## 🔧 Troubleshooting

### Common Issues

#### 1. MongoDB Connection Failed

```
Error: MongoServerSelectionError: connection timed out
```

**Solutions:**
- Check MongoDB URI is correct
- Verify IP whitelist in Atlas
- Check network/firewall settings
- Ensure MongoDB service is running

#### 2. Redis Connection Refused

```
Error: Redis connection to localhost:6379 failed
```

**Solutions:**
- Check Redis server is running
- Verify host/port configuration
- Check password if authentication enabled
- Verify Redis Cloud connection string

#### 3. Worker Not Processing Jobs

**Solutions:**
- Check Redis connection in worker
- Verify queue name matches
- Check for error logs in worker
- Ensure concurrency is > 0

#### 4. CORS Errors

```
Access to fetch blocked by CORS policy
```

**Solutions:**
- Add frontend URL to CORS whitelist
- Check CLIENT_URL environment variable
- Verify credentials handling

#### 5. Import Failures

**Solutions:**
- Check external API availability
- Verify XML parsing configuration
- Check error logs for specific failures
- Increase timeout for slow APIs

### Useful Commands

```bash
# Check MongoDB connection
mongosh "mongodb://localhost:27017/job-importer" --eval "db.stats()"

# Check Redis connection
redis-cli -h localhost -p 6379 ping

# View Docker logs
docker logs job-importer-server -f

# Check port availability
netstat -an | findstr "5000"  # Windows
lsof -i :5000                  # Linux/macOS

# Test API endpoint
curl http://localhost:5000/health

# View BullMQ queue status
curl http://localhost:5000/api/v1/queue/status
```

---

## 📞 Support

If you encounter issues not covered in this guide:

1. Check the [GitHub Issues](https://github.com/your-repo/issues)
2. Review application logs
3. Check service status pages (MongoDB Atlas, Redis Cloud)
4. Open a new issue with:
   - Error message
   - Steps to reproduce
   - Environment details
   - Relevant logs

---

*Deployment Guide Version: 1.0.0*  
*Last Updated: January 22, 2026*
