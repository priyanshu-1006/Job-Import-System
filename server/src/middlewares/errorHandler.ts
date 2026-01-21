import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { logger, HTTP_STATUS, ERROR_CODES } from '../utils';

/**
 * Custom API Error class
 */
export class ApiError extends Error {
    statusCode: number;
    code: string;
    details?: unknown;

    constructor(
        statusCode: number,
        message: string,
        code: string = ERROR_CODES.UNKNOWN,
        details?: unknown
    ) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.name = 'ApiError';

        // Maintain proper stack trace
        Error.captureStackTrace(this, this.constructor);
    }

    static badRequest(message: string, details?: unknown): ApiError {
        return new ApiError(HTTP_STATUS.BAD_REQUEST, message, ERROR_CODES.VALIDATION_ERROR, details);
    }

    static notFound(message: string): ApiError {
        return new ApiError(HTTP_STATUS.NOT_FOUND, message, ERROR_CODES.NOT_FOUND);
    }

    static internal(message: string = 'Internal server error'): ApiError {
        return new ApiError(HTTP_STATUS.INTERNAL_SERVER_ERROR, message, ERROR_CODES.UNKNOWN);
    }
}

/**
 * Global error handler middleware
 */
export function errorHandler(
    err: Error | ApiError | ZodError,
    req: Request,
    res: Response,
    _next: NextFunction
): void {
    // Log error
    logger.error(`Error: ${err.message}`, {
        path: req.path,
        method: req.method,
        stack: err.stack,
    });

    // Handle Zod validation errors
    if (err instanceof ZodError) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            error: {
                code: ERROR_CODES.VALIDATION_ERROR,
                message: 'Validation failed',
                details: err.errors.map((e) => ({
                    field: e.path.join('.'),
                    message: e.message,
                })),
            },
        });
        return;
    }

    // Handle custom API errors
    if (err instanceof ApiError) {
        res.status(err.statusCode).json({
            success: false,
            error: {
                code: err.code,
                message: err.message,
                details: err.details,
            },
        });
        return;
    }

    // Handle MongoDB duplicate key error
    if ((err as any).code === 11000) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            error: {
                code: ERROR_CODES.DUPLICATE_ENTRY,
                message: 'Duplicate entry',
                details: (err as any).keyValue,
            },
        });
        return;
    }

    // Handle MongoDB validation error
    if (err.name === 'ValidationError') {
        res.status(HTTP_STATUS.BAD_REQUEST).json({
            success: false,
            error: {
                code: ERROR_CODES.VALIDATION_ERROR,
                message: err.message,
            },
        });
        return;
    }

    // Default internal server error
    res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
        success: false,
        error: {
            code: ERROR_CODES.UNKNOWN,
            message:
                process.env.NODE_ENV === 'production'
                    ? 'An unexpected error occurred'
                    : err.message,
        },
    });
}

export default errorHandler;
