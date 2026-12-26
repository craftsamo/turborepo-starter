import type { Page } from '@playwright/test';
import type { WethBalancesResponse } from '../src/types/weth';

/**
 * Stands in for the balances endpoint, so no test reaches an RPC node: each read gets the next of
 * `answers`, the last one repeating. `fail` is a read the server could not make.
 */
export async function installWethBalances(
  page: Page,
  answers: Array<WethBalancesResponse | 'fail'>,
): Promise<void> {
  let reads = 0;
  await page.route('**/api/showcase/weth', (route) => {
    if (route.request().method() !== 'POST') return route.fallback();
    const answer = answers[Math.min(reads++, answers.length - 1)];
    return answer === 'fail'
      ? route.fulfill({ status: 502, json: { error: 'readFailed' } })
      : route.fulfill({ json: answer });
  });
}
