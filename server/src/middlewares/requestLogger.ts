import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils';

/**
 * Request logging middleware
 * Logs incoming requests with timing information
 */
export function requestLogger(req: Request, res: Response, next: NextFunction): void {
    const startTime = Date.now();

    // Log request start
    logger.info(`→ ${req.method} ${req.path}`);

    // Log response on finish
    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const statusColor = res.statusCode >= 400 ? '❌' : '✅';

        logger.info(
            `${statusColor} ${req.method} ${req.path} - ${res.statusCode} (${duration}ms)`
        );
    });

    next();
}

export default requestLogger;
