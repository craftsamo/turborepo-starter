import type { EIP1193Provider } from 'viem';
import { act } from '../testUtils';
import { ALICE, HASH, SEPOLIA_HEX } from './fixtures';

const METAMASK_INFO = { uuid: 'u1', name: 'MetaMask', icon: '', rdns: 'io.metamask' };

/**
 * A wallet of `ALICE`, answering in lower case as some wallets do. `eth_accounts` shares the account
 * only once the site is `permitted`. A transaction it sends is confirmed at the first ask.
 */
export const fakeWallet = ({ permitted = false } = {}) => {
  const listeners = new Set<(accounts: string[]) => void>();
  const requestAccounts = vi.fn(async () => [ALICE.toLowerCase()]);
  const sendTransaction = vi.fn(async (): Promise<string> => HASH);
  const receipt = vi.fn(async (): Promise<{ status: string } | null> => ({ status: '0x1' }));
  const request = vi.fn(async ({ method }: { method: string; params?: unknown }) => {
    if (method === 'eth_requestAccounts') return requestAccounts();
    if (method === 'eth_accounts') return permitted ? [ALICE.toLowerCase()] : [];
    if (method === 'wallet_revokePermissions') return null;
    if (method === 'eth_chainId') return SEPOLIA_HEX;
    if (method === 'eth_sendTransaction') return sendTransaction();
    if (method === 'eth_getTransactionReceipt') return receipt();
    throw new Error(`Unexpected method ${method}`);
  });
  const provider = {
    request,
    on: (_event: string, listener: (accounts: string[]) => void) => listeners.add(listener),
    removeListener: (_event: string, listener: (accounts: string[]) => void) =>
      listeners.delete(listener),
  } as unknown as EIP1193Provider;
  const emitAccounts = (accounts: string[]) =>
    act(() => listeners.forEach((listener) => listener(accounts)));
  const methods = () => request.mock.calls.map(([args]) => args.method);
  return { provider, request, requestAccounts, sendTransaction, receipt, methods, emitAccounts };
};

/** Announces the wallet over EIP-6963, as MetaMask unless told otherwise. */
export const announce = (provider: EIP1193Provider, info = METAMASK_INFO) =>
  window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail: { info, provider } }));

const cleanups: Array<() => void> = [];

/** Answers the page's request with this wallet, like wallets do. */
export const announceOnRequest = (provider: EIP1193Provider, info = METAMASK_INFO) => {
  const answer = () => announce(provider, info);
  window.addEventListener('eip6963:requestProvider', answer);
  cleanups.push(() => window.removeEventListener('eip6963:requestProvider', answer));
};

export const stopAnnouncing = () => cleanups.splice(0).forEach((cleanup) => cleanup());
