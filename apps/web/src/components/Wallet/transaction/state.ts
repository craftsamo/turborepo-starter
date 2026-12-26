import type { Hex } from 'viem';
import type { ReceiptResult } from './receipt';

/** Why a transaction stopped without a hash; only `unclear` may have sent it. */
export type TransactionStopReason =
  | 'rejected'
  | 'chainRejected'
  | 'chainUnsupported'
  | 'accountChanged'
  | 'failed'
  | 'unclear';

/**
 * Where sending a transaction stands.
 *
 * - `idle`: nothing was sent yet.
 * - `checking`: reading the wallet's account and chain, without asking the person anything.
 * - `switching`: the wallet is asked to switch to (or add) the chain and waits for the person.
 * - `signing`: the wallet shows the transaction and waits for the person.
 * - `pending`: sent, and waiting for the receipt.
 * - `offChain`: sent, but the wallet is on another network now, which does not know the transaction.
 * - `confirmed`: the receipt says it succeeded.
 * - `reverted`: the receipt says it failed on the chain.
 * - `timedOut`: no receipt arrived in time; the transaction may still be mined.
 * - `rejected`: the person declined the transaction.
 * - `chainRejected`: the person declined switching to, or adding, the chain.
 * - `chainUnsupported`: the wallet cannot use the chain.
 * - `accountChanged`: the wallet's selected account is not the one shown.
 * - `unclear`: the wallet was asked to send but did not say whether it did, so the transaction may
 *   be on its way.
 * - `failed`: anything else stopped it.
 */
export type TransactionStatus =
  | { kind: 'idle' | 'checking' | 'switching' | 'signing' }
  | { kind: 'pending' | 'offChain' | ReceiptResult; hash: Hex }
  | { kind: TransactionStopReason };

export type TransactionAction =
  | { type: 'started' }
  | { type: 'switchRequested' }
  | { type: 'switched' }
  | { type: 'sent'; hash: Hex }
  | { type: 'stopped'; reason: TransactionStopReason }
  | { type: 'chainSeen'; onChain: boolean }
  | { type: 'receipt'; result: ReceiptResult };

export const initialTransactionStatus: TransactionStatus = { kind: 'idle' };

/** Whether a send is under way: the wallet or the chain is being waited for. */
export const isSending = ({ kind }: TransactionStatus) =>
  kind === 'checking' ||
  kind === 'switching' ||
  kind === 'signing' ||
  kind === 'pending' ||
  kind === 'offChain';

/** Whether the transaction was, or may have been, handed to the network. */
export const mayHaveSent = (status: TransactionStatus) =>
  status.kind === 'signing' || status.kind === 'unclear' || 'hash' in status;

/** Whether a send ended without the page knowing if the transaction goes through. */
export const isUnresolved = ({ kind }: TransactionStatus) =>
  kind === 'timedOut' || kind === 'unclear';

/** The ends of a send that did not get the transaction confirmed. */
type TransactionFailure =
  | { kind: TransactionStopReason }
  | { kind: Exclude<ReceiptResult, 'confirmed'>; hash: Hex };

/** Whether the send ended without the transaction being confirmed. */
export const hasFailed = (status: TransactionStatus): status is TransactionFailure => {
  const { kind } = status;
  return (
    kind === 'rejected' ||
    kind === 'reverted' ||
    kind === 'timedOut' ||
    kind === 'chainRejected' ||
    kind === 'chainUnsupported' ||
    kind === 'accountChanged' ||
    kind === 'unclear' ||
    kind === 'failed'
  );
};

export function transactionReducer(
  status: TransactionStatus,
  action: TransactionAction,
): TransactionStatus {
  switch (action.type) {
    case 'started':
      return isSending(status) ? status : { kind: 'checking' };
    case 'switchRequested':
      return status.kind === 'checking' ? { kind: 'switching' } : status;
    case 'switched':
      return status.kind === 'checking' || status.kind === 'switching'
        ? { kind: 'signing' }
        : status;
    case 'sent':
      return status.kind === 'signing' ? { kind: 'pending', hash: action.hash } : status;
    case 'stopped':
      return status.kind === 'signing' ||
        // Before `signing` the wallet was not asked to send, so nothing about it is unclear.
        (action.reason !== 'unclear' && (status.kind === 'checking' || status.kind === 'switching'))
        ? { kind: action.reason }
        : status;
    case 'chainSeen': {
      if (status.kind !== 'pending' && status.kind !== 'offChain') return status;
      const kind = action.onChain ? 'pending' : 'offChain';
      return kind === status.kind ? status : { kind, hash: status.hash };
    }
    case 'receipt':
      return status.kind === 'pending' || status.kind === 'offChain'
        ? { kind: action.result, hash: status.hash }
        : status;
  }
}
