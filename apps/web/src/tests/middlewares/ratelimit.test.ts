import { type NextFetchEvent, NextRequest, NextResponse } from 'next/server';
import { ratelimit } from '../../middlewares/ratelimit';

describe('ratelimit', () => {
  const limited = ratelimit(() => NextResponse.next(), { maxRequests: 2 });

  const send = async (sent: string, caller: string) => {
    const request = new NextRequest('http://localhost/', {
      headers: { 'x-forwarded-for': `${sent}, ${caller}` },
    });

    return (await limited(request, {} as NextFetchEvent)) as Response;
  };

  it('limits a caller that sends a different address each time', async () => {
    const first = await send('192.0.2.1', '203.0.113.1');
    const second = await send('192.0.2.2', '203.0.113.1');
    const third = await send('192.0.2.3', '203.0.113.1');

    expect(first.headers.get('X-RateLimit-Remaining')).toBe('1');
    expect(second.headers.get('X-RateLimit-Remaining')).toBe('0');
    expect(third.status).toBe(429);
  });

  it('counts callers that send the same address apart', async () => {
    const first = await send('192.0.2.4', '203.0.113.2');
    const second = await send('192.0.2.4', '203.0.113.3');

    expect(first.headers.get('X-RateLimit-Remaining')).toBe('1');
    expect(second.headers.get('X-RateLimit-Remaining')).toBe('1');
  });
});
