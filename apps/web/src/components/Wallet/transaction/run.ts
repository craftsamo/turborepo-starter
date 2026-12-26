import type { Address, Chain, EIP1193Provider, Hex } from 'viem';
import { isUserRejection } from '../provider';
import { ensureChain, type ChainResult } from './chain';
import { waitForReceipt } from './receipt';
import { accountMatches, sendTransaction, type TransactionRequest } from './send';
import { isSending, type TransactionAction, type TransactionStopReason } from './state';
import { applyTransaction, isWatched, readTransaction } from './store';

/** Who sends a transaction, through which wallet and on which chain. */
export interface TransactionSender {
  provider: EIP1193Provider | null;
  /** The account shown on the screen; nothing is sent when the wallet has another one selected. */
  address: Address;
  chain: Chain;
}

/** Why the send stops when the wallet does not end up on the chain. */
const CHAIN_STOP_REASONS: Record<Exclude<ChainResult, 'ok'>, TransactionStopReason> = {
  rejected: 'chainRejected',
  unsupported: 'chainUnsupported',
  failed: 'failed',
};

/**
 * The whole flow of one send, recorded in the store under `key`; ignored while a send is under way
 * there. Never throws.
 *
 * It asks the wallet to send only while somebody watches `key`. From then on it runs to the end,
 * watched or not.
 */
export async function runTransaction(
  key: string,
  { provider, address, chain }: TransactionSender,
  request: TransactionRequest,
): Promise<void> {
  if (isSending(readTransaction(key))) return;
  // The caller may reuse the object while the wallet asks.
  const captured = { ...request };
  const apply = (action: TransactionAction) => applyTransaction(key, action);
  const stop = (reason: TransactionStopReason) => apply({ type: 'stopped', reason });

  // Before the first await, so that a second press is refused even before a re-render.
  apply({ type: 'started' });
  if (!provider) return stop('failed');
  try {
    const chainResult = await ensureChain(provider, chain, () =>
      apply({ type: 'switchRequested' }),
    );
    if (chainResult !== 'ok') return stop(CHAIN_STOP_REASONS[chainResult]);
    // Checked last: the person can change the account while the wallet asks about the network.
    if (!(await accountMatches(provider, address))) return stop('accountChanged');
  } catch {
    return stop('failed');
  }
  // Nothing was sent yet: a send that nobody watches any more ends here and leaves no trace.
  // No await may come between this check and asking the wallet to send.
  if (!isWatched(key)) return stop('failed');
  apply({ type: 'switched' });

  let hash: Hex;
  try {
    hash = await sendTransaction(provider, captured, { from: address, chainId: chain.id });
  } catch (error) {
    return stop(isUserRejection(error) ? 'rejected' : 'unclear');
  }
  apply({ type: 'sent', hash });
  const result = await waitForReceipt(
    provider,
    { hash, chainId: chain.id },
    { onNoReceipt: (onChain) => apply({ type: 'chainSeen', onChain }) },
  );
  apply({ type: 'receipt', result });
}
