import type { Address } from 'viem';
import {
  initialTransactionStatus,
  isSending,
  isUnresolved,
  mayHaveSent,
  transactionReducer,
  type TransactionAction,
  type TransactionStatus,
} from './state';

/**
 * The transactions of this page load, by key. They live outside React because a transaction outlives
 * the component that sent it. Written only from event handlers and effects, so it stays empty on the
 * server, where it would be shared between requests.
 */
const transactions = new Map<string, TransactionStatus>();

/**
 * How an earlier send under a key ended, when its transaction may still go through. A later send that
 * ends without sending anything brings it back, because the earlier one may have paid.
 */
const unresolved = new Map<string, TransactionStatus>();

/** What to call when the status under a key changes. */
const watchers = new Map<string, Set<() => void>>();

export const transactionKey = (id: string, chainId: number, address: Address): string =>
  `${id}:${chainId}:${address.toLowerCase()}`;

export const readTransaction = (key: string): TransactionStatus =>
  transactions.get(key) ?? initialTransactionStatus;

export const isWatched = (key: string): boolean => watchers.has(key);

/**
 * Why a send stopped before anything was sent is of no use once nobody is there to read it; what was
 * or may have been sent is kept until another transaction is sent under the key.
 */
const forgetIfNothingSent = (key: string) => {
  const status = readTransaction(key);
  if (isSending(status) || mayHaveSent(status)) return;
  const earlier = unresolved.get(key);
  if (earlier) transactions.set(key, earlier);
  else transactions.delete(key);
};

export function applyTransaction(key: string, action: TransactionAction): void {
  const previous = readTransaction(key);
  const next = transactionReducer(previous, action);
  if (next === previous) return;

  if (action.type === 'started' && isUnresolved(previous)) unresolved.set(key, previous);
  if (action.type === 'sent') unresolved.delete(key);
  transactions.set(key, next);
  watchers.get(key)?.forEach((notify) => notify());
  if (!isWatched(key)) forgetIfNothingSent(key);
}

export function watchTransaction(key: string, notify: () => void): () => void {
  const watching = watchers.get(key) ?? new Set();
  watchers.set(key, watching.add(notify));

  return () => {
    if (!watching.delete(notify) || watching.size > 0) return;
    watchers.delete(key);
    forgetIfNothingSent(key);
  };
}

/** For tests, which share this module: forgets every transaction. */
export const forgetTransactions = (): void => {
  transactions.clear();
  unresolved.clear();
};
