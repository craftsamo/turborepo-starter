'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Address } from 'viem';
import type { WethBalances, WethBalancesResponse } from '@/types/weth';

const BALANCES_ENDPOINT = '/api/showcase/weth';

export interface WethBalancesRead {
  /** `null` until an answer arrives, at first and after a failed read. */
  balances: WethBalances | null;
  failed: boolean;
  /** Reads again; its identity does not change. */
  reload: () => void;
}

const UNREAD = { balances: null, failed: false };

async function readBalances(address: Address, signal: AbortSignal): Promise<WethBalances> {
  const response = await fetch(BALANCES_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address }),
    cache: 'no-store',
    signal,
  });
  if (!response.ok) throw new Error(`Reading the balances failed with ${response.status}.`);
  const { eth, weth } = (await response.json()) as WethBalancesResponse;
  return { eth: BigInt(eth), weth: BigInt(weth) };
}

/** The ETH and WETH balances of `address`, read through the app's server. */
export function useWethBalances(address: Address): WethBalancesRead {
  const [read, setRead] = useState<Omit<WethBalancesRead, 'reload'>>(UNREAD);
  /** Counts the reloads, so that each one reads again. */
  const [request, setRequest] = useState(0);
  const reload = useCallback(() => {
    // Balances stay on the screen while they are read again; a failure makes way for the new try.
    setRead((last) => (last.failed ? UNREAD : last));
    setRequest((count) => count + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    readBalances(address, controller.signal).then(
      (balances) => {
        if (!controller.signal.aborted) setRead({ balances, failed: false });
      },
      () => {
        if (!controller.signal.aborted) setRead({ balances: null, failed: true });
      },
    );
    return () => controller.abort();
  }, [address, request]);

  return { ...read, reload };
}
