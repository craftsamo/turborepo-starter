import { StrictMode } from 'react';
import type { EIP1193Provider } from 'viem';
import { sepolia } from 'viem/chains';
import {
  useTransaction,
  type TransactionInput,
  type TransactionRequest,
} from '@/components/Wallet/transaction';
import { act, renderHook } from '../testUtils';
import { ALICE, HASH, SEPOLIA_HEX } from './fixtures';

export const CONTRACT = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
export const REQUEST: TransactionRequest = { to: CONTRACT, data: '0xd0e30db0', value: 1n };

interface Asked {
  method: string;
  resolve: (value: unknown) => void;
  reject: (error: unknown) => void;
}

/** A wallet that holds every request until the test answers it, in the order they were asked. */
export const heldWallet = () => {
  const waiting: Asked[] = [];
  const request = vi.fn(
    ({ method }: { method: string; params?: unknown }) =>
      new Promise((resolve, reject) => {
        waiting.push({ method, resolve, reject });
      }),
  );
  const take = (method: string) => {
    const next = waiting.shift();
    expect(next?.method).toBe(method);
    return next as Asked;
  };
  return {
    request,
    provider: { request } as unknown as EIP1193Provider,
    methods: () => request.mock.calls.map(([{ method }]) => method),
    answer: async (method: string, value: unknown) => {
      const asked = take(method);
      await act(async () => asked.resolve(value));
    },
    refuse: async (method: string, error: unknown) => {
      const asked = take(method);
      await act(async () => asked.reject(error));
    },
  };
};

export type HeldWallet = ReturnType<typeof heldWallet>;

/** The store outlives a test, so every setup names its own transaction. */
let setups = 0;

/** Renders `useTransaction` with a held wallet; `mount` renders it once more for the same transaction. */
export const setupTransaction = (
  overrides: Partial<TransactionInput> = {},
  { strict = false } = {},
) => {
  const wallet = heldWallet();
  const onConfirmed = vi.fn();
  setups += 1;
  const input: TransactionInput = {
    id: `wrap-${setups}`,
    provider: wallet.provider,
    address: ALICE,
    chain: sepolia,
    onConfirmed,
    ...overrides,
  };
  const mount = (initialProps: TransactionInput = input) =>
    renderHook((props: TransactionInput) => useTransaction(props), {
      initialProps,
      wrapper: strict ? StrictMode : undefined,
    });
  const hook = mount();
  const send = () => act(() => hook.result.current.send(REQUEST));
  return { ...hook, mount, wallet, onConfirmed, input, send };
};

/** Answers the checks, up to the wallet showing the transaction. */
export const reachSigning = async (wallet: HeldWallet) => {
  await wallet.answer('eth_chainId', SEPOLIA_HEX);
  await wallet.answer('eth_accounts', [ALICE]);
};

export const reachPending = async (wallet: HeldWallet) => {
  await reachSigning(wallet);
  await wallet.answer('eth_sendTransaction', HASH);
};

export const confirm = async (wallet: HeldWallet) => {
  await reachPending(wallet);
  await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });
};

export const sends = (wallet: HeldWallet) =>
  wallet.methods().filter((method) => method === 'eth_sendTransaction').length;
