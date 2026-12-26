import { HttpRequestError } from 'viem';
import { rateLimitConfigs } from '@workspace/constants';
import { POST } from '@/app/api/showcase/weth/route';
import { resetRateLimits } from '@/server/rateLimit';
import { readWethBalances } from '@/server/weth';
import { ALICE as ADDRESS } from '../../../../helpers/fixtures';

vi.mock('@/server/weth', () => ({ readWethBalances: vi.fn() }));

const ENDPOINT = 'https://rpc.example.test/v2/rpc-key-value';
const read = vi.mocked(readWethBalances);

const post = (body: string, headers?: Record<string, string>) =>
  POST(new Request('http://localhost/api/showcase/weth', { method: 'POST', body, headers }));
const postAddress = (address: unknown) => post(JSON.stringify({ address }));

beforeEach(() => {
  resetRateLimits();
  read.mockReset();
  read.mockResolvedValue({ eth: 1n, weth: 2n });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('POST /api/showcase/weth', () => {
  it('answers the balances as decimal strings', async () => {
    read.mockResolvedValue({ eth: 9007199254740993n, weth: 0n });

    const response = await postAddress(ADDRESS);

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-RateLimit-Limit')).toBe(
      rateLimitConfigs.api.maxRequests.toString(),
    );
    expect(await response.json()).toEqual({ eth: '9007199254740993', weth: '0' });
  });

  it('hands a lower-case address on checksummed', async () => {
    await postAddress(ADDRESS.toLowerCase());

    expect(read).toHaveBeenCalledWith(ADDRESS);
  });

  it.each([
    ['invalid JSON', '{'],
    ['a null body', 'null'],
    ['a missing address', '{}'],
    ['a non-string address', '{"address":1}'],
    ['a malformed address', '{"address":"nope"}'],
  ])('rejects %s without a read', async (_label, body) => {
    const response = await post(body);

    expect(response.status).toBe(400);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'invalidAddress' });
    expect(read).not.toHaveBeenCalled();
  });

  it('answers 502 and logs neither the RPC path nor the address', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    read.mockRejectedValue(
      new HttpRequestError({
        body: { method: 'eth_getBalance', params: [ADDRESS] },
        status: 401,
        url: ENDPOINT,
      }),
    );

    const response = await postAddress(ADDRESS);

    expect(response.status).toBe(502);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toEqual({ error: 'readFailed' });
    const logged = log.mock.calls.flat().join('\n');
    expect(logged).toContain('HTTP request failed');
    expect(logged).not.toContain('rpc-key-value');
    expect(logged.toLowerCase()).not.toContain(ADDRESS.toLowerCase());
  });

  it('answers 429 over the limit', async () => {
    for (let index = 0; index < rateLimitConfigs.api.maxRequests; index++) {
      expect((await postAddress(ADDRESS)).status).toBe(200);
    }
    read.mockClear();

    const response = await postAddress(ADDRESS);
    const body = await response.json();

    expect(response.status).toBe(429);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(body).toEqual({ error: 'rateLimited', retryAfter: expect.any(Number) });
    expect(response.headers.get('Retry-After')).toBe(String(body.retryAfter));
    expect(read).not.toHaveBeenCalled();
  });

  it('limits a caller that forges another address each time', async () => {
    const forgedAddresses = ['192.0.2.1', '192.0.2.2', '192.0.2.3'];

    for (const [index, forged] of forgedAddresses.entries()) {
      const response = await post(JSON.stringify({ address: ADDRESS }), {
        'x-forwarded-for': `${forged}, 203.0.113.1`,
      });

      expect(response.headers.get('X-RateLimit-Remaining')).toBe(
        String(rateLimitConfigs.api.maxRequests - 1 - index),
      );
    }
  });
});
