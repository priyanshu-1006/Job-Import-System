import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { generateTokens, verifyToken } from '../utils/jwt';
import { ApiError } from '../middlewares';
import { HTTP_STATUS, logger } from '../utils';

/**
 * Auth Controller
 * Handles user authentication operations
 */
class AuthController {
    /**
     * POST /auth/register
     * Register a new user
     */
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password, name } = req.body;

            // Check if user already exists
            const existingUser = await User.findOne({ email: email.toLowerCase() });
            if (existingUser) {
                throw ApiError.badRequest('User with this email already exists');
            }

            // Create new user
            const user = await User.create({
                email,
                password,
                name,
                role: 'admin', // First user is admin, change logic as needed
            });

            // Generate tokens
            const tokens = generateTokens(user);

            // Update last login
            user.lastLoginAt = new Date();
            await user.save();

            logger.info(`New user registered: ${user.email}`);

            res.status(HTTP_STATUS.CREATED).json({
                success: true,
                data: {
                    user: {
                        id: user._id,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                    },
                    ...tokens,
                },
                message: 'Registration successful',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/login
     * Login user and return tokens
     */
    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { email, password } = req.body;

            // Find user with password included
            const user = await User.findByEmail(email);

            if (!user) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password', 'INVALID_CREDENTIALS');
            }

            if (!user.isActive) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Account is deactivated', 'ACCOUNT_INACTIVE');
            }

            // Verify password
            const isPasswordValid = await user.comparePassword(password);

            if (!isPasswordValid) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid email or password', 'INVALID_CREDENTIALS');
            }

            // Generate tokens
            const tokens = generateTokens(user);

            // Update last login
            user.lastLoginAt = new Date();
            await user.save();

            logger.info(`User logged in: ${user.email}`);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    user: {
                        id: user._id,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                    },
                    ...tokens,
                },
                message: 'Login successful',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/refresh
     * Refresh access token using refresh token
     */
    async refreshToken(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { refreshToken } = req.body;

            if (!refreshToken) {
                throw ApiError.badRequest('Refresh token is required');
            }

            // Verify refresh token
            let decoded;
            try {
                decoded = verifyToken(refreshToken);
            } catch (error: any) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid refresh token', 'INVALID_REFRESH_TOKEN');
            }

            if (decoded.type !== 'refresh') {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid token type', 'INVALID_TOKEN_TYPE');
            }

            // Find user
            const user = await User.findById(decoded.userId);

            if (!user || !user.isActive) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'User not found or inactive', 'USER_NOT_FOUND');
            }

            // Generate new tokens
            const tokens = generateTokens(user);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: tokens,
                message: 'Token refreshed successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * GET /auth/me
     * Get current user profile
     */
    async getProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const user = req.user;

            if (!user) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Not authenticated', 'AUTH_REQUIRED');
            }

            res.status(HTTP_STATUS.OK).json({
                success: true,
                data: {
                    user: {
                        id: user._id,
                        email: user.email,
                        name: user.name,
                        role: user.role,
                        lastLoginAt: user.lastLoginAt,
                        createdAt: user.createdAt,
                    },
                },
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * PUT /auth/password
     * Change user password
     */
    async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { currentPassword, newPassword } = req.body;
            const user = req.user;

            if (!user) {
                throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Not authenticated', 'AUTH_REQUIRED');
            }

            // Get user with password
            const userWithPassword = await User.findById(user._id).select('+password');

            if (!userWithPassword) {
                throw ApiError.notFound('User not found');
            }

            // Verify current password
            const isPasswordValid = await userWithPassword.comparePassword(currentPassword);

            if (!isPasswordValid) {
                throw ApiError.badRequest('Current password is incorrect');
            }

            // Update password
            userWithPassword.password = newPassword;
            await userWithPassword.save();

            logger.info(`Password changed for user: ${user.email}`);

            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Password changed successfully',
            });
        } catch (error) {
            next(error);
        }
    }

    /**
     * POST /auth/logout
     * Logout (invalidate token - client-side token removal)
     */
    async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // In a production app, you might want to blacklist the token
            // For now, we just acknowledge the logout
            res.status(HTTP_STATUS.OK).json({
                success: true,
                message: 'Logged out successfully',
            });
        } catch (error) {
            next(error);
        }
    }
}

// Export singleton instance
export const authController = new AuthController();
export default authController;
