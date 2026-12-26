import type { EIP1193Provider } from 'viem';

/** What the page knows about a wallet, apart from its provider. */
export interface WalletInfo {
  /** The EIP-6963 `uuid`, or `INJECTED_WALLET_ID` for the `window.ethereum` fallback. */
  id: string;
  /** `null` is an unknown injected wallet. */
  name: string | null;
  icon: string | null;
  /**
   * The wallet's reverse-DNS name; for the `window.ethereum` fallback, that of the known wallet it
   * is, if any.
   */
  rdns: string | null;
}

/** A wallet on this page, with the provider to talk to it. */
export interface DetectedWallet {
  info: WalletInfo;
  provider: EIP1193Provider;
}

/** `window.ethereum`, with the flags the wallets that inject it set. */
export type InjectedProvider = EIP1193Provider & Readonly<Record<string, unknown>>;
