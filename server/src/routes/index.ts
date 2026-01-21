import { Router } from 'express';
import jobRoutes from './jobRoutes';
import importLogRoutes from './importLogRoutes';
import dashboardRoutes from './dashboardRoutes';
import queueRoutes from './queueRoutes';
import exportRoutes from './exportRoutes';
import authRoutes from './authRoutes';
import { apiLimiter, authenticate } from '../middlewares';

const router = Router();

/**
 * API Routes v1
 * Base path: /api/v1
 */

// Apply rate limiting to all API routes
router.use(apiLimiter);

// Public Routes
router.use('/auth', authRoutes);

// Protected Routes
router.use(authenticate);
router.use('/jobs', jobRoutes);
router.use('/import-logs', importLogRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/queue', queueRoutes);
router.use('/export', exportRoutes);

export default router;
