import { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

/**
 * Request validation middleware factory
 * Validates request body, query, or params against a Zod schema
 */
export function validateRequest<T>(
    schema: ZodSchema<T>,
    source: 'body' | 'query' | 'params' = 'body'
) {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            const data = req[source];
            const result = schema.parse(data);

            // Replace with validated/transformed data
            (req as any)[source] = result;

            next();
        } catch (error) {
            next(error);
        }
    };
}

/**
 * Validate request body
 */
export function validateBody<T>(schema: ZodSchema<T>) {
    return validateRequest(schema, 'body');
}

/**
 * Validate request query parameters
 */
export function validateQuery<T>(schema: ZodSchema<T>) {
    return validateRequest(schema, 'query');
}

/**
 * Validate request path parameters
 */
export function validateParams<T>(schema: ZodSchema<T>) {
    return validateRequest(schema, 'params');
}

export default { validateRequest, validateBody, validateQuery, validateParams };
