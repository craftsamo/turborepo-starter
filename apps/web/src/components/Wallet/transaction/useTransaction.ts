'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { runTransaction, type TransactionSender } from './run';
import type { TransactionRequest } from './send';
import { initialTransactionStatus, type TransactionStatus } from './state';
import { readTransaction, transactionKey, watchTransaction } from './store';

export interface TransactionInput extends TransactionSender {
  /**
   * Names the one thing this transaction is for, such as `` `pay:${orderId}` ``. Its status is kept
   * under this id, the chain and the account, so a component that comes back finds it. Requests that
   * differ must not share an id: one order would show, and be blocked by, the payment of another.
   */
  id: string;
  /**
   * Called once the receipt confirms while this component shows the transaction, so what it changed
   * can be read again.
   */
  onConfirmed?: () => void;
}

export interface Transaction {
  status: TransactionStatus;
  /** Runs the whole flow; ignored while a send is under way. */
  send: (request: TransactionRequest) => void;
}

const serverStatus = () => initialTransactionStatus;

/**
 * Sends a transaction from `address`: makes the wallet use `chain`, checks the wallet's account,
 * sends the transaction and waits for its receipt.
 *
 * A transaction outlives the component: its status is there again when a component with the same
 * `id`, chain and address mounts later in this page load. A send that no component shows any more
 * ends before the wallet is asked to send, and leaves no trace. Once the wallet was asked, it carries
 * on to the receipt whether or not anything shows it, so that the person is not invited to pay twice.
 */
export function useTransaction(input: TransactionInput): Transaction {
  const key = transactionKey(input.id, input.chain.id, input.address);
  const subscribe = useCallback((notify: () => void) => watchTransaction(key, notify), [key]);
  const status = useSyncExternalStore(subscribe, () => readTransaction(key), serverStatus);
  const inputRef = useRef(input);
  /** What the last effect saw, to tell a confirmation that happens from one that was there. */
  const seenRef = useRef({ key, status });

  // A layout effect, so that a child's effect that sends already reads this render's input.
  useLayoutEffect(() => {
    inputRef.current = input;
  });

  useEffect(() => {
    const seen = seenRef.current;
    seenRef.current = { key, status };
    // By identity, not kind: every confirmation is a status object of its own, so this does not
    // depend on a render having shown the send in between.
    if (seen.key === key && seen.status !== status && status.kind === 'confirmed') {
      inputRef.current.onConfirmed?.();
    }
  }, [key, status]);

  const send = useCallback((request: TransactionRequest) => {
    const { id, provider, address, chain } = inputRef.current;
    void runTransaction(
      transactionKey(id, chain.id, address),
      { provider, address, chain },
      request,
    );
  }, []);

  return { status, send };
}
