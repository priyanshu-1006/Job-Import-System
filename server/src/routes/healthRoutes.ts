import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { getQueueMetrics } from '../config/queue';
import { redisConnection } from '../config/redis';
import { HTTP_STATUS } from '../utils';

const router = Router();

/**
 * Health Check Routes
 * Base path: /health
 */

/**
 * Basic health check
 */
router.get('/', (req: Request, res: Response) => {
    res.status(HTTP_STATUS.OK).json({
        success: true,
        message: 'Job Importer API is running',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'development',
        version: '1.0.0',
    });
});

/**
 * Detailed health check
 */
router.get('/detailed', async (req: Request, res: Response) => {
    const startTime = Date.now();

    const checks: Record<string, { status: string; latency?: number; error?: string }> = {};

    // Check MongoDB
    try {
        const mongoStart = Date.now();
        const mongoState = mongoose.connection.readyState;
        checks.mongodb = {
            status: mongoState === 1 ? 'healthy' : 'unhealthy',
            latency: Date.now() - mongoStart,
        };
    } catch (error) {
        checks.mongodb = { status: 'unhealthy', error: (error as Error).message };
    }

    // Check Redis
    try {
        const redisStart = Date.now();
        await redisConnection.ping();
        checks.redis = {
            status: 'healthy',
            latency: Date.now() - redisStart,
        };
    } catch (error) {
        checks.redis = { status: 'unhealthy', error: (error as Error).message };
    }

    // Check Queue
    try {
        const queueStart = Date.now();
        const metrics = await getQueueMetrics();
        checks.queue = {
            status: metrics.paused ? 'paused' : 'healthy',
            latency: Date.now() - queueStart,
        };
    } catch (error) {
        checks.queue = { status: 'unhealthy', error: (error as Error).message };
    }

    // Calculate overall status
    const allHealthy = Object.values(checks).every(
        (check) => check.status === 'healthy' || check.status === 'paused'
    );

    res.status(allHealthy ? HTTP_STATUS.OK : HTTP_STATUS.SERVICE_UNAVAILABLE).json({
        success: allHealthy,
        status: allHealthy ? 'healthy' : 'degraded',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        memory: {
            used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
            total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
            unit: 'MB',
        },
        checks,
        responseTime: Date.now() - startTime,
    });
});

/**
 * Readiness check (for Kubernetes)
 */
router.get('/ready', async (req: Request, res: Response) => {
    try {
        // Check if MongoDB is connected
        if (mongoose.connection.readyState !== 1) {
            throw new Error('MongoDB not connected');
        }

        // Check if Redis is connected
        await redisConnection.ping();

        res.status(HTTP_STATUS.OK).json({ ready: true });
    } catch (error) {
        res.status(HTTP_STATUS.SERVICE_UNAVAILABLE).json({
            ready: false,
            error: (error as Error).message,
        });
    }
});

/**
 * Liveness check (for Kubernetes)
 */
router.get('/live', (req: Request, res: Response) => {
    res.status(HTTP_STATUS.OK).json({ live: true });
});

export default router;
