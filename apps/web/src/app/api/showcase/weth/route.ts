import { getAddress, isAddress } from 'viem';
import { rateLimitConfigs } from '@workspace/constants';
import { getClientIP } from '@/lib/clientIp';
import { StructuredLogger } from '@/lib/logger';
import { consumeRateLimit, rateLimitHeaders } from '@/server/rateLimit';
import type { RateLimitResult } from '@/server/rateLimit';
import { describeError } from '@/server/redact';
import { readWethBalances } from '@/server/weth';
import type { WethBalancesResponse } from '@/types/weth';

const logger = new StructuredLogger({ name: 'weth' });

function answer(
  limit: RateLimitResult,
  status: number,
  body: object,
  headers?: Record<string, string>,
): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', ...rateLimitHeaders(limit), ...headers },
  });
}

/**
 * The ETH and WETH balances of the address in the body. POST, although it only reads, so that
 * addresses stay out of URLs and access logs.
 */
export async function POST(request: Request): Promise<Response> {
  const limit = consumeRateLimit(getClientIP(request.headers), rateLimitConfigs.api);
  if (!limit.allowed) {
    return answer(
      limit,
      429,
      { error: 'rateLimited', retryAfter: limit.retryAfter },
      { 'Retry-After': limit.retryAfter.toString() },
    );
  }

  const body: { address?: unknown } | null = await request.json().catch(() => null);
  const address = body?.address;
  if (typeof address !== 'string' || !isAddress(address, { strict: false })) {
    return answer(limit, 400, { error: 'invalidAddress' });
  }

  try {
    const { eth, weth } = await readWethBalances(getAddress(address));
    const balances: WethBalancesResponse = { eth: eth.toString(), weth: weth.toString() };
    return answer(limit, 200, balances);
  } catch (error) {
    logger.error(describeError(error));
    return answer(limit, 502, { error: 'readFailed' });
  }
}
