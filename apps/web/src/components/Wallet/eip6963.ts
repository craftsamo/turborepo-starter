import type { EIP1193Provider } from 'viem';
import { findInjectedWallet } from './knownWallets';
import type { DetectedWallet, InjectedProvider, WalletInfo } from './types';

/** The `id` of the wallet found only as `window.ethereum`, with no EIP-6963 announcement. */
export const INJECTED_WALLET_ID = 'injected';

interface AnnounceEvent extends Event {
  detail: {
    info: { uuid: string; name: string; icon: string; rdns: string };
    provider: EIP1193Provider;
  };
}

const ANNOUNCE_EVENT = 'eip6963:announceProvider';
const REQUEST_EVENT = 'eip6963:requestProvider';
const INJECTED_INITIALIZED_EVENT = 'ethereum#initialized';

/** The key a wallet is remembered by: its `rdns`, or {@link INJECTED_WALLET_ID} without one. */
export const walletKey = ({ rdns }: WalletInfo) => rdns ?? INJECTED_WALLET_ID;

/** Another wallet than a known one is left unnamed, not named after the one it imitates. */
const injectedWallet = (provider: InjectedProvider): DetectedWallet => {
  const [rdns, known] = findInjectedWallet(provider) ?? [];
  return {
    info: {
      id: INJECTED_WALLET_ID,
      name: known?.name ?? null,
      icon: null,
      rdns: rdns ?? null,
    },
    provider,
  };
};

const sameList = (a: DetectedWallet[], b: DetectedWallet[]) =>
  a.length === b.length && a.every((wallet, index) => wallet === b[index]);

/**
 * Follows the wallets in the browser: those announced over EIP-6963 (one per `rdns`, the first
 * announcement wins), or, while none has been announced, `window.ethereum` as a single wallet.
 * `onChange` gets a new array whenever the list changes; the returned function stops watching.
 */
export function watchWallets(onChange: (wallets: DetectedWallet[]) => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const announced: DetectedWallet[] = [];
  const announcedKeys = new Set<string>();
  let injected: DetectedWallet | null = null;
  let current: DetectedWallet[] = [];

  const publish = () => {
    const next = announced.length > 0 ? [...announced] : injected ? [injected] : [];
    if (sameList(current, next)) return;
    current = next;
    onChange(next);
  };

  const readInjected = () => {
    const provider = (window as { ethereum?: InjectedProvider }).ethereum;
    if (!provider) return;
    if (injected?.provider !== provider) injected = injectedWallet(provider);
    publish();
  };

  const onAnnounce = (event: Event) => {
    const { info, provider } = (event as AnnounceEvent).detail;
    const rdns = info.rdns || null;
    const key = rdns ?? info.uuid;
    if (announcedKeys.has(key)) return;
    announcedKeys.add(key);
    announced.push({
      info: { id: info.uuid, name: info.name, icon: info.icon || null, rdns },
      provider,
    });
    publish();
  };

  window.addEventListener(ANNOUNCE_EVENT, onAnnounce);
  window.addEventListener(INJECTED_INITIALIZED_EVENT, readInjected);
  window.dispatchEvent(new Event(REQUEST_EVENT));
  readInjected();

  return () => {
    window.removeEventListener(ANNOUNCE_EVENT, onAnnounce);
    window.removeEventListener(INJECTED_INITIALIZED_EVENT, readInjected);
  };
}
