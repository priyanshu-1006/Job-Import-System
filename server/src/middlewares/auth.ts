import { Request, Response, NextFunction } from 'express';
import { User, IUserDocument } from '../models/User';
import { verifyToken, DecodedToken } from '../utils/jwt';
import { ApiError } from './errorHandler';
import { logger, HTTP_STATUS } from '../utils';

/**
 * Extend Express Request to include user
 */
declare global {
    namespace Express {
        interface Request {
            user?: IUserDocument;
            userId?: string;
        }
    }
}

/**
 * Authentication middleware
 * Validates JWT token and attaches user to request
 */
export async function authenticate(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw ApiError.badRequest('No authentication token provided');
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            throw ApiError.badRequest('Invalid authentication token format');
        }

        // Verify token
        let decoded: DecodedToken;
        try {
            decoded = verifyToken(token);
        } catch (error: any) {
            if (error.name === 'TokenExpiredError') {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Token has expired', 'TOKEN_EXPIRED');
            }
            if (error.name === 'JsonWebTokenError') {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid token', 'INVALID_TOKEN');
            }
            throw error;
        }

        // Check if it's an access token
        if (decoded.type !== 'access') {
            throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid token type', 'INVALID_TOKEN_TYPE');
        }

        // Find user
        const user = await User.findById(decoded.userId);

        if (!user) {
            throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User not found', 'USER_NOT_FOUND');
        }

        if (!user.isActive) {
            throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User account is deactivated', 'ACCOUNT_INACTIVE');
        }

        // Attach user to request
        req.user = user;
        req.userId = decoded.userId;

        next();
    } catch (error) {
        next(error);
    }
}

/**
 * Authorization middleware - Check if user has required role
 */
export function authorize(...allowedRoles: string[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required', 'AUTH_REQUIRED'));
        }

        if (!allowedRoles.includes(req.user.role)) {
            return next(
                new ApiError(
                    HTTP_STATUS.FORBIDDEN,
                    'You do not have permission to perform this action',
                    'FORBIDDEN'
                )
            );
        }

        next();
    };
}

/**
 * Optional authentication middleware
 * Attaches user if token is present, but doesn't require it
 */
export async function optionalAuth(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }

        const token = authHeader.split(' ')[1];

        if (!token) {
            return next();
        }

        try {
            const decoded = verifyToken(token);

            if (decoded.type === 'access') {
                const user = await User.findById(decoded.userId);
                if (user && user.isActive) {
                    req.user = user;
                    req.userId = decoded.userId;
                }
            }
        } catch {
            // Token invalid, continue without user
        }

        next();
    } catch (error) {
        next(error);
    }
}

export default { authenticate, authorize, optionalAuth };
