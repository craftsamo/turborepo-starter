import 'server-only';
import type { RateLimitConfig } from '@workspace/constants';

/** The request's place in its caller's fixed window. */
export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  /** Unix seconds when the window resets. */
  resetAt: number;
  /** Seconds to wait before trying again, at least 1. */
  retryAfter: number;
}

/** Requests counted until the millisecond reset time. */
interface RequestRecord {
  count: number;
  resetTime: number;
}

const requestCounts = new Map<string, RequestRecord>();
const CLEANUP_THRESHOLD = 512;
const MILLISECONDS_PER_SECOND = 1000;

/** The caller, from the proxy headers: `x-forwarded-for`, `x-real-ip`, `cf-connecting-ip`, else `unknown`. */
export function clientKey(headers: Headers): string {
  return (
    headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    headers.get('x-real-ip')?.trim() ||
    headers.get('cf-connecting-ip')?.trim() ||
    'unknown'
  );
}

/**
 * Counts one request against the caller's window and says whether it may proceed.
 *
 * For route handlers. Counts are per process. `middlewares/ratelimit.ts` is the one that limits
 * whole requests in the proxy.
 */
export function consumeRateLimit(key: string, config: RateLimitConfig): RateLimitResult {
  const now = Date.now();
  let record = requestCounts.get(key);
  if (!record || now > record.resetTime) {
    record = { count: 0, resetTime: now + config.windowMs };
    requestCounts.set(key, record);
  }
  record.count++;

  if (requestCounts.size > CLEANUP_THRESHOLD) {
    for (const [client, window] of requestCounts) {
      if (now > window.resetTime) requestCounts.delete(client);
    }
  }

  return {
    allowed: record.count <= config.maxRequests,
    limit: config.maxRequests,
    remaining: Math.max(0, config.maxRequests - record.count),
    resetAt: Math.ceil(record.resetTime / MILLISECONDS_PER_SECOND),
    retryAfter: Math.max(1, Math.ceil((record.resetTime - now) / MILLISECONDS_PER_SECOND)),
  };
}

/** Headers that let the caller pace itself. */
export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  return {
    'X-RateLimit-Limit': result.limit.toString(),
    'X-RateLimit-Remaining': result.remaining.toString(),
    'X-RateLimit-Reset': result.resetAt.toString(),
  };
}

/** Forgets every window. For tests. */
export function resetRateLimits(): void {
  requestCounts.clear();
}
