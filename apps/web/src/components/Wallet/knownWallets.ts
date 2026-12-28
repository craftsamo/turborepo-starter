import type { InjectedProvider, WalletInfo } from './types';

/** A wallet whose official icon is bundled with the site. */
export interface KnownWallet {
  name: string;
  /** A path under `public/`. */
  icon: string;
  /** The official download page. */
  download: string;
  /** The universal link that opens `pageUrl` in the wallet app's in-app browser. */
  openInApp: (pageUrl: string) => string;
  /**
   * The link to the app's own URL scheme that does the same, for a browser that does not hand
   * universal links to apps; it leads nowhere without the app. No documentation describes these
   * links (MetaMask's and Rabby's are read from the source of their apps, Phantom's is what other
   * sites use), so check them again if they stop opening the app.
   */
  openInAppByScheme: (pageUrl: string) => string;
  /**
   * Whether `window.ethereum` is this wallet, for a browser where it does not announce itself over
   * EIP-6963.
   */
  isInjected: (provider: InjectedProvider) => boolean;
}

/**
 * Flags of wallets that also set `isMetaMask` to pass as MetaMask, after the `metaMask` target of
 * wagmi's injected connector, with the ones RainbowKit adds for Coinbase Wallet and Trust Wallet.
 * Wallets announce themselves over EIP-6963 now, so this list only guards the `window.ethereum`
 * fallback.
 */
const IMPERSONATOR_FLAGS = [
  'isApexWallet',
  'isAvalanche',
  'isBitKeep',
  'isBlockWallet',
  'isCoinbaseWallet',
  'isKuCoinWallet',
  'isMathWallet',
  'isOkxWallet',
  'isOKExWallet',
  'isOneInchIOSWallet',
  'isOneInchAndroidWallet',
  'isOpera',
  'isPhantom',
  'isPortal',
  'isRabby',
  'isTokenPocket',
  'isTokenary',
  'isTrust',
  'isTrustWallet',
  'isUniswapWallet',
  'isZerion',
] as const;

/**
 * Whether `window.ethereum` is MetaMask itself. Brave Wallet sets `isMetaMask` too; MetaMask's own
 * provider in Brave keeps its `_events` and `_state`.
 */
const isGenuineMetaMask = (provider: InjectedProvider) => {
  if (!provider.isMetaMask) return false;
  if (provider.isBraveWallet && !provider._events && !provider._state) return false;
  return !IMPERSONATOR_FLAGS.some((flag) => provider[flag]);
};

// What follows the prefix of each wallet's universal link and of its URL scheme link.
const metaMaskTarget = (pageUrl: string) => `dapp/${pageUrl.replace(/^https?:\/\//, '')}`;

const phantomTarget = (pageUrl: string) =>
  `browse/${encodeURIComponent(pageUrl)}?ref=${encodeURIComponent(new URL(pageUrl).origin)}`;

const rabbyTarget = (pageUrl: string) =>
  `go.rabby.io/mobile/?_cmd=open-dapp&dapp=${encodeURIComponent(pageUrl)}`;

/**
 * The wallets offered by name, keyed by EIP-6963 `rdns`; any other wallet in the browser can still
 * be connected. To offer another one, add an entry here and its icon under `public/wallets/`. The
 * icons are trademarks of their owners, shown only to identify the wallets, and are not covered by
 * this repository's license.
 */
export const KNOWN_WALLETS: Readonly<Record<string, KnownWallet>> = {
  'io.metamask': {
    name: 'MetaMask',
    icon: '/wallets/metamask.svg',
    download: 'https://metamask.com/download',
    openInApp: (pageUrl) => `https://link.metamask.io/${metaMaskTarget(pageUrl)}`,
    openInAppByScheme: (pageUrl) => `metamask://${metaMaskTarget(pageUrl)}`,
    isInjected: isGenuineMetaMask,
  },
  'app.phantom': {
    name: 'Phantom',
    icon: '/wallets/phantom.svg',
    download: 'https://phantom.com/download',
    openInApp: (pageUrl) => `https://phantom.com/ul/${phantomTarget(pageUrl)}`,
    openInAppByScheme: (pageUrl) => `phantom://${phantomTarget(pageUrl)}`,
    isInjected: (provider) => Boolean(provider.isPhantom),
  },
  'io.rabby': {
    name: 'Rabby Wallet',
    icon: '/wallets/rabby.svg',
    download: 'https://rabby.io/',
    // The link is read from the source of Rabby's app (RabbyHub/rabby-mobile); its developer docs
    // do not describe it, so check it again if it stops opening the app.
    openInApp: (pageUrl) => `https://${rabbyTarget(pageUrl)}`,
    openInAppByScheme: (pageUrl) => `rabbygo://${rabbyTarget(pageUrl)}`,
    isInjected: (provider) => Boolean(provider.isRabby),
  },
};

const knownWallet = (rdns: string | null) =>
  rdns && Object.hasOwn(KNOWN_WALLETS, rdns) ? KNOWN_WALLETS[rdns] : undefined;

/** The first known wallet `window.ethereum` is, with its `rdns`. */
export function findInjectedWallet(
  provider: InjectedProvider,
): [rdns: string, wallet: KnownWallet] | undefined {
  return Object.entries(KNOWN_WALLETS).find(([, wallet]) => wallet.isInjected(provider));
}

/** The known wallets none of `detected` is, so a person using another wallet can still reach them. */
export function otherKnownWallets(detected: readonly WalletInfo[]): Array<[string, KnownWallet]> {
  const here = new Set(detected.map(({ rdns }) => rdns));
  return Object.entries(KNOWN_WALLETS).filter(([rdns]) => !here.has(rdns));
}

/**
 * The icon to show for a wallet: the bundled one of a known `rdns`, else the icon the wallet
 * announced, else `null`.
 */
export function walletIcon({ rdns, icon }: Pick<WalletInfo, 'rdns' | 'icon'>): string | null {
  return knownWallet(rdns)?.icon ?? icon;
}
