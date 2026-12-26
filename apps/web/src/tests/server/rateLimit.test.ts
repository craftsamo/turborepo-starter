import type { RateLimitConfig } from '@workspace/constants';
import { clientKey, consumeRateLimit, rateLimitHeaders, resetRateLimits } from '@/server/rateLimit';

const CONFIG: RateLimitConfig = { windowMs: 1000, maxRequests: 2 };

beforeEach(() => {
  resetRateLimits();
  vi.useFakeTimers();
  vi.setSystemTime(0);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('consumeRateLimit', () => {
  it('allows the limit, decreases remaining requests and rejects excess requests', () => {
    expect(consumeRateLimit('client', CONFIG)).toEqual({
      allowed: true,
      limit: 2,
      remaining: 1,
      resetAt: 1,
      retryAfter: 1,
    });
    expect(consumeRateLimit('client', CONFIG)).toMatchObject({ allowed: true, remaining: 0 });
    expect(consumeRateLimit('client', CONFIG)).toMatchObject({
      allowed: false,
      remaining: 0,
      retryAfter: 1,
    });
  });

  it('starts a new window after expiry and keeps retryAfter at least one', () => {
    consumeRateLimit('client', CONFIG);
    consumeRateLimit('client', CONFIG);
    vi.advanceTimersByTime(CONFIG.windowMs);
    expect(consumeRateLimit('client', CONFIG)).toMatchObject({ allowed: false, retryAfter: 1 });
    vi.advanceTimersByTime(1);
    expect(consumeRateLimit('client', CONFIG)).toMatchObject({ allowed: true, remaining: 1 });
  });

  it('counts clients independently', () => {
    consumeRateLimit('first', CONFIG);
    consumeRateLimit('first', CONFIG);
    expect(consumeRateLimit('second', CONFIG).remaining).toBe(1);
  });

  it('returns rate limit headers with a reset in Unix seconds', () => {
    vi.setSystemTime(1500);
    expect(rateLimitHeaders(consumeRateLimit('client', CONFIG))).toEqual({
      'X-RateLimit-Limit': '2',
      'X-RateLimit-Remaining': '1',
      'X-RateLimit-Reset': '3',
    });
  });

  it('forgets windows when reset', () => {
    consumeRateLimit('client', CONFIG);
    resetRateLimits();
    expect(consumeRateLimit('client', CONFIG).remaining).toBe(1);
  });

  it('cleans expired records without resetting active clients above the threshold', () => {
    for (let index = 0; index < 512; index++) consumeRateLimit(`old-${index}`, CONFIG);
    vi.advanceTimersByTime(CONFIG.windowMs + 1);
    consumeRateLimit('active', CONFIG);
    expect(consumeRateLimit('active', CONFIG).remaining).toBe(0);
    expect(consumeRateLimit('old-0', CONFIG).remaining).toBe(1);
  });
});

describe('clientKey', () => {
  it.each([
    [
      {
        'x-forwarded-for': ' 192.0.2.1 , 192.0.2.2',
        'x-real-ip': '192.0.2.3',
        'cf-connecting-ip': '192.0.2.4',
      },
      '192.0.2.1',
    ],
    [{ 'x-forwarded-for': ' , 192.0.2.2', 'x-real-ip': ' 192.0.2.3 ' }, '192.0.2.3'],
    [{ 'x-real-ip': '192.0.2.3', 'cf-connecting-ip': '192.0.2.4' }, '192.0.2.3'],
    [{ 'x-real-ip': ' ', 'cf-connecting-ip': ' 192.0.2.4 ' }, '192.0.2.4'],
    [{ 'cf-connecting-ip': ' ' }, 'unknown'],
    [{}, 'unknown'],
  ])('chooses the first nonempty proxy address from %j', (headers, expected) => {
    expect(clientKey(new Headers(headers))).toBe(expected);
  });
});
