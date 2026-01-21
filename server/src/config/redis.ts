import IORedis, { RedisOptions } from 'ioredis';
import logger from '../utils/logger';

/**
 * Redis connection options for BullMQ
 */
export const redisOptions: RedisOptions = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: null, // Required for BullMQ
    enableReadyCheck: false,
};

/**
 * Create Redis connection for BullMQ
 */
export const createRedisConnection = (): IORedis => {
    const redis = new IORedis({
        ...redisOptions,
        retryStrategy: (times: number) => {
            if (times > 3) {
                logger.error('Redis connection failed after 3 retries');
                return null; // Stop retrying
            }
            const delay = Math.min(times * 200, 2000);
            return delay;
        },
    });

    redis.on('connect', () => {
        logger.info('✅ Redis connected successfully');
    });

    redis.on('ready', () => {
        logger.info('✅ Redis is ready to accept commands');
    });

    redis.on('error', (err) => {
        logger.error('Redis connection error:', err.message);
    });

    redis.on('close', () => {
        logger.warn('Redis connection closed');
    });

    redis.on('reconnecting', () => {
        logger.info('Redis reconnecting...');
    });

    return redis;
};

// Export a singleton connection
export const redisConnection = createRedisConnection();

export default redisConnection;
