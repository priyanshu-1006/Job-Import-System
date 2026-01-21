/**
 * Job Importer API Server
 * 
 * A scalable job import system that fetches jobs from external RSS/XML APIs,
 * processes them via Redis queues, and provides comprehensive import tracking.
 */

import 'dotenv/config';
import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';

import { connectDatabase } from './config';
import { swaggerSpec } from './config/swagger';
import routes from './routes';
import healthRoutes from './routes/healthRoutes';
import { errorHandler, requestLogger, apiLimiter } from './middlewares';
import { startCronJobs } from './jobs';
import { logger, HTTP_STATUS } from './utils';

// Initialize Express app
const app: Application = express();
const PORT = process.env.PORT || 5000;

/**
 * Middleware Setup
 */

// Security headers
app.use(helmet({
    contentSecurityPolicy: false, // Disable for Swagger UI
}));

// Compression
app.use(compression());

// CORS configuration
app.use(
    cors({
        origin: process.env.CLIENT_URL || 'http://localhost:3000',
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging (Morgan for development)
if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('dev'));
}

// Custom request logging
app.use(requestLogger);

/**
 * Swagger Documentation
 */
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
    customCss: '.swagger-ui .topbar { display: none }',
    customSiteTitle: 'Job Importer API Docs',
}));

/**
 * Health Check Endpoints
 */
app.use('/health', healthRoutes);

/**
 * API Routes
 */
app.use('/api/v1', routes);

/**
 * 404 Handler
 */
app.use((req: Request, res: Response) => {
    res.status(HTTP_STATUS.NOT_FOUND).json({
        success: false,
        error: {
            code: 'NOT_FOUND',
            message: `Route ${req.method} ${req.path} not found`,
        },
    });
});

/**
 * Global Error Handler
 */
app.use(errorHandler);

/**
 * Start Server
 */
async function startServer(): Promise<void> {
    try {
        // Connect to MongoDB
        await connectDatabase();

        // Start cron jobs (only if not in test mode)
        if (process.env.NODE_ENV !== 'test') {
            startCronJobs();
        }

        // Start Express server
        app.listen(PORT, () => {
            logger.info(`🚀 Server is running on port ${PORT}`);
            logger.info(`📍 API Base URL: http://localhost:${PORT}/api/v1`);
            logger.info(`📚 API Docs: http://localhost:${PORT}/api-docs`);
            logger.info(`🏥 Health Check: http://localhost:${PORT}/health`);
            logger.info(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
        });
    } catch (error) {
        logger.error('Failed to start server:', error);
        process.exit(1);
    }
}

// Start the server
startServer();

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason: unknown) => {
    logger.error('Unhandled Rejection:', reason);
});

// Handle uncaught exceptions
process.on('uncaughtException', (error: Error) => {
    logger.error('Uncaught Exception:', error);
    process.exit(1);
});

export default app;
