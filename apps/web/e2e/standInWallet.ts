import type { Page } from '@playwright/test';
import { appChain } from '../src/config/chain';

/**
 * Stand-in injected wallets. They never contact a network: each answers the few
 * EIP-1193 requests the app makes from memory and keeps its "permitted" flag in
 * `localStorage`, so a reload behaves like a real wallet that remembers the site.
 */

/** A wallet to install in the page. */
export interface StandIn {
  name: string;
  /** Announced over EIP-6963 under this reverse-DNS name, unless `legacy`. */
  rdns: string;
  /** The account it hands out. */
  account: string;
  /** Exposed only as `window.ethereum`, with no EIP-6963 announcement. */
  legacy?: boolean;
  /** Sets the flag MetaMask sets on `window.ethereum`. */
  isMetaMask?: boolean;
  /** `eth_requestAccounts` throws `{ code: 4001 }`. */
  rejectConnect?: boolean;
  /** `eth_requestAccounts` never answers, as while the wallet waits for the person. */
  stallConnect?: boolean;
  /** `wallet_revokePermissions` is supported (otherwise it throws `{ code: 4200 }`). */
  canRevoke?: boolean;
  /** The chain it reports, as a decimal id. Defaults to the app's chain. */
  chainId?: number;
  /**
   * The wallet does not have the requested chain: switching to it throws `{ code: 4902 }` until
   * `wallet_addEthereumChain` succeeded. `added` adds it and stays on the current chain, `rejected`
   * throws `{ code: 4001 }`.
   */
  addChain?: 'added' | 'rejected';
  /** `eth_sendTransaction` throws `{ code: 4001 }`. */
  rejectSend?: boolean;
  /** There is never a receipt, as while the transaction waits to be mined. */
  stallReceipt?: boolean;
}

/** The accounts the stand-ins hand out. */
export const ALICE = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';
export const BOB = '0x70997970C51812dc3A010C7d01b50e0d17dc79C8';

export const metamask: StandIn = {
  name: 'MetaMask',
  rdns: 'io.metamask',
  account: ALICE,
  canRevoke: true,
};
export const phantom: StandIn = { name: 'Phantom', rdns: 'app.phantom', account: BOB };
export const rabby: StandIn = { name: 'Rabby Wallet', rdns: 'io.rabby', account: ALICE };
export const brave: StandIn = { name: 'Brave Wallet', rdns: 'com.brave.wallet', account: ALICE };

/** The hash `eth_sendTransaction` answers with, and the receipt is looked up by. */
const SENT_HASH = `0x${'ab'.repeat(32)}`;

/** A request a stand-in answered. */
export interface Asked {
  wallet: string;
  method: string;
  params: unknown;
}

declare global {
  interface Window {
    __standInAsked: Asked[];
    __standInSetAccounts: (rdns: string, accounts: string[]) => void;
  }
}

/** Installs the wallets before the page's own scripts run. */
export async function installWallets(page: Page, wallets: StandIn[] = []): Promise<void> {
  const arg = {
    standIns: wallets.map((wallet) => ({ chainId: appChain.id, ...wallet })),
    sentHash: SENT_HASH,
  };
  await page.addInitScript(({ standIns, sentHash }: { standIns: StandIn[]; sentHash: string }) => {
    type Listener = (...args: unknown[]) => void;

    const asked: Asked[] = [];
    window.__standInAsked = asked;
    const listeners = new Map<string, Map<string, Set<Listener>>>();
    const permittedKey = (rdns: string) => `__standIn:${rdns}`;
    const icon =
      'data:image/svg+xml,' +
      encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24'/>");

    const emit = (rdns: string, event: string, ...args: unknown[]) => {
      listeners
        .get(rdns)
        ?.get(event)
        ?.forEach((listener) => listener(...args));
    };

    const createProvider = (standIn: StandIn) => {
      const { rdns, account } = standIn;
      const isPermitted = () => localStorage.getItem(permittedKey(rdns)) === '1';
      let chainId = standIn.chainId ?? 0;
      let hasChain = !standIn.addChain;
      const rejection = () =>
        Object.assign(new Error('User rejected the request.'), { code: 4001 });

      return {
        ...(standIn.isMetaMask ? { isMetaMask: true } : {}),
        request: async ({ method, params }: { method: string; params?: unknown }) => {
          asked.push({ wallet: rdns, method, params });
          switch (method) {
            case 'eth_requestAccounts':
              if (standIn.stallConnect) return new Promise(() => {});
              if (standIn.rejectConnect) throw rejection();
              localStorage.setItem(permittedKey(rdns), '1');
              return [account.toLowerCase()];
            case 'eth_accounts':
              return isPermitted() ? [account.toLowerCase()] : [];
            case 'wallet_revokePermissions':
              if (!standIn.canRevoke) {
                throw Object.assign(new Error('Unsupported method.'), { code: 4200 });
              }
              localStorage.removeItem(permittedKey(rdns));
              return null;
            case 'eth_chainId':
              return `0x${chainId.toString(16)}`;
            case 'wallet_switchEthereumChain': {
              if (!hasChain) {
                throw Object.assign(new Error('Unrecognized chain ID.'), { code: 4902 });
              }
              const [{ chainId: requested }] = params as [{ chainId: string }];
              chainId = Number.parseInt(requested, 16);
              emit(rdns, 'chainChanged', requested);
              return null;
            }
            case 'wallet_addEthereumChain':
              if (standIn.addChain === 'rejected') throw rejection();
              hasChain = true;
              return null;
            case 'eth_sendTransaction':
              if (standIn.rejectSend) throw rejection();
              return sentHash;
            case 'eth_getTransactionReceipt':
              return standIn.stallReceipt
                ? null
                : { transactionHash: sentHash, blockNumber: '0x1', status: '0x1' };
            default:
              throw Object.assign(new Error(`Unsupported method: ${method}`), { code: 4200 });
          }
        },
        on: (event: string, listener: Listener) => {
          const byEvent = listeners.get(rdns) ?? new Map<string, Set<Listener>>();
          listeners.set(rdns, byEvent);
          const set = byEvent.get(event) ?? new Set<Listener>();
          byEvent.set(event, set);
          set.add(listener);
        },
        removeListener: (event: string, listener: Listener) => {
          listeners.get(rdns)?.get(event)?.delete(listener);
        },
      };
    };

    const announced = standIns
      .filter(({ legacy }) => !legacy)
      .map((standIn) => ({
        info: { uuid: `uuid-${standIn.rdns}`, name: standIn.name, icon, rdns: standIn.rdns },
        provider: createProvider(standIn),
      }));
    const announce = () => {
      for (const detail of announced) {
        window.dispatchEvent(new CustomEvent('eip6963:announceProvider', { detail }));
      }
    };
    window.addEventListener('eip6963:requestProvider', announce);
    announce();

    const legacy = standIns.find((standIn) => standIn.legacy);
    if (legacy) {
      Object.defineProperty(window, 'ethereum', {
        value: createProvider(legacy),
        configurable: true,
      });
    }

    window.__standInSetAccounts = (rdns, accounts) => emit(rdns, 'accountsChanged', accounts);
  }, arg);
}

/** Presses the wallet page's connect button, then the wallet `name` in the chooser. */
export async function connectWith(page: Page, name = 'MetaMask'): Promise<void> {
  await page.getByRole('button', { name: 'Connect wallet', exact: true }).click();
  await page.getByRole('button', { name }).click();
}

/** Every request the stand-ins answered since the page loaded. */
export const asked = (page: Page): Promise<Asked[]> => page.evaluate(() => window.__standInAsked);

/** Makes a stand-in report these accounts (an empty list is a locked wallet). */
export const setAccounts = (page: Page, rdns: string, accounts: string[]): Promise<void> =>
  page.evaluate(([id, list]) => window.__standInSetAccounts(id, list), [rdns, accounts] as const);
