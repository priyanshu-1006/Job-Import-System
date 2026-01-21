import jwt from 'jsonwebtoken';
import { IUserDocument } from '../models/User';

/**
 * JWT Configuration
 */
const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '30d';

/**
 * Token payload interface
 */
export interface TokenPayload {
    userId: string;
    email: string;
    role: string;
    type: 'access' | 'refresh';
}

/**
 * Decoded token interface
 */
export interface DecodedToken extends TokenPayload {
    iat: number;
    exp: number;
}

/**
 * Generate access token
 */
export function generateAccessToken(user: IUserDocument): string {
    const payload: Omit<TokenPayload, 'type'> = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
    };

    return jwt.sign(
        { ...payload, type: 'access' },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN as any }
    );
}

/**
 * Generate refresh token
 */
export function generateRefreshToken(user: IUserDocument): string {
    const payload: Omit<TokenPayload, 'type'> = {
        userId: user._id.toString(),
        email: user.email,
        role: user.role,
    };

    return jwt.sign(
        { ...payload, type: 'refresh' },
        JWT_SECRET,
        { expiresIn: JWT_REFRESH_EXPIRES_IN as any }
    );
}

/**
 * Generate both tokens
 */
export function generateTokens(user: IUserDocument): {
    accessToken: string;
    refreshToken: string;
} {
    return {
        accessToken: generateAccessToken(user),
        refreshToken: generateRefreshToken(user),
    };
}

/**
 * Verify token
 */
export function verifyToken(token: string): DecodedToken {
    return jwt.verify(token, JWT_SECRET) as DecodedToken;
}

/**
 * Decode token without verification (for reading expired tokens)
 */
export function decodeToken(token: string): DecodedToken | null {
    return jwt.decode(token) as DecodedToken | null;
}

export default {
    generateAccessToken,
    generateRefreshToken,
    generateTokens,
    verifyToken,
    decodeToken,
};
