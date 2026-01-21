import rateLimit from 'express-rate-limit';
import { HTTP_STATUS } from '../utils';

/**
 * General API rate limiter
 */
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests, please try again after 15 minutes',
        },
    },
    standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
    legacyHeaders: false, // Disable `X-RateLimit-*` headers
});

/**
 * Strict rate limiter for import triggers
 */
export const importLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5, // Limit each IP to 5 import requests per minute
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many import requests, please wait before trying again',
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
});

/**
 * Very strict limiter for destructive operations
 */
export const destructiveLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 2, // Limit each IP to 2 requests per minute
    message: {
        success: false,
        error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Destructive operation rate limited',
        },
    },
    standardHeaders: true,
    legacyHeaders: false,
});

export default { apiLimiter, importLimiter, destructiveLimiter };
