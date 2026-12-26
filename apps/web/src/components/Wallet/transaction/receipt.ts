import type { EIP1193Provider, Hex } from 'viem';
import { readWallet } from '../provider';
import { isOnChain, sleep } from './chain';

/** How the transaction ended, as far as the page waited for it. */
export type ReceiptResult = 'confirmed' | 'reverted' | 'timedOut';

/** How long to wait between two asks for the receipt. */
const POLL_INTERVAL_MS = 4_000;

/** How long to wait for the receipt before giving up (10 minutes). */
const RECEIPT_TIMEOUT_MS = 600_000;

/** The `status` of a receipt whose transaction succeeded. */
const STATUS_SUCCESS = '0x1';

/** The `status` of a receipt whose transaction failed on the chain. */
const STATUS_REVERTED = '0x0';

interface WaitForReceiptOptions {
  intervalMs?: number;
  timeoutMs?: number;
  /** Called after each ask that brought no receipt, with whether the wallet is on the chain now. */
  onNoReceipt?: (onChain: boolean) => void;
}

/** The `status` of the receipt of `hash`; `undefined` when the wallet has none or cannot say. */
const receiptStatus = async (provider: EIP1193Provider, hash: Hex) => {
  try {
    const receipt = await readWallet(() =>
      provider.request({ method: 'eth_getTransactionReceipt', params: [hash] }),
    );
    return receipt?.status;
  } catch {
    return undefined;
  }
};

/**
 * Polls for the receipt of `hash`, sent on `chainId`, until it says how the transaction ended or
 * `timeoutMs` passes. While the wallet is on another network it cannot see the receipt, so the wait
 * goes on past `timeoutMs` until it is back. Never throws.
 */
export async function waitForReceipt(
  provider: EIP1193Provider,
  { hash, chainId }: { hash: Hex; chainId: number },
  {
    intervalMs = POLL_INTERVAL_MS,
    timeoutMs = RECEIPT_TIMEOUT_MS,
    onNoReceipt,
  }: WaitForReceiptOptions = {},
): Promise<ReceiptResult> {
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    // Read before the ask: a device that slept through the deadline asks once more when it wakes.
    const isLastAsk = Date.now() >= deadline;
    const status = await receiptStatus(provider, hash);
    if (status === STATUS_SUCCESS) return 'confirmed';
    if (status === STATUS_REVERTED) return 'reverted';
    // A wallet that cannot say its chain is no reason to claim it has left.
    const onChain = await isOnChain(provider, chainId).catch(() => true);
    onNoReceipt?.(onChain);
    if (isLastAsk && onChain) return 'timedOut';
    const remaining = deadline - Date.now();
    await sleep(remaining > 0 ? Math.min(intervalMs, remaining) : intervalMs);
  }
}
