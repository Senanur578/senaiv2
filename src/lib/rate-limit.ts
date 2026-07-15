import Redis from 'ioredis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

// Reuse a single Redis connection for rate limiting
let _redis: Redis | null = null;
function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
    });
    _redis.on('error', () => {
      // Silently fail — rate limiting is best-effort
    });
  }
  return _redis;
}
/**
 * Sliding window rate limiter backed by Redis.
 * Falls back to allowing the request if Redis is unavailable.
 */
export async function rateLimit(key: string, limit: number, windowSecs: number): Promise<RateLimitResult> {
  const redis = getRedis();
  const now = Date.now();
  const windowMs = windowSecs * 1000;
  const redisKey = `rl:${key}`;
  try {
    // Lua script for atomic sliding window check
    const script = `
      local key = KEYS[1]
      local now = tonumber(ARGV[1])
      local window = tonumber(ARGV[2])
      local limit = tonumber(ARGV[3])
      local windowStart = now - window

      redis.call('ZREMRANGEBYSCORE', key, '-inf', windowStart)
      local count = redis.call('ZCARD', key)

      if count < limit then
        redis.call('ZADD', key, now, now .. '-' .. math.random(1, 1000000))
        redis.call('PEXPIRE', key, window)
        return {1, limit - count - 1}
      else
        local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
        local resetAt = oldest[2] and (tonumber(oldest[2]) + window) or (now + window)
        return {0, 0, resetAt}
      end
    `;
    const result = (await redis.eval(script, 1, redisKey, now, windowMs, limit)) as number[];
    const allowed = result[0] === 1;
    const remaining = result[1] ?? 0;
    const resetAtMs = result[2] ? result[2] : now + windowMs;
    return {
      allowed,
      remaining,
      resetAt: new Date(resetAtMs),
    };
  }
  catch {
    // Redis unavailable — allow request (fail open)
    return {
      allowed: true,
      remaining: limit - 1,
      resetAt: new Date(now + windowMs),
    };
  }
}
/** 60 requests per minute per IP address */
export function apiLimiter(ip: string) {
  return rateLimit(`api:${ip}`, 60, 60);
}
/** 10 auth attempts per minute per IP address */
export function authLimiter(ip: string) {
  return rateLimit(`auth:${ip}`, 10, 60);
}
/** 30 generation requests per minute per userId */
export function generationLimiter(userId: string) {
  return rateLimit(`gen:${userId}`, 30, 60);
}
