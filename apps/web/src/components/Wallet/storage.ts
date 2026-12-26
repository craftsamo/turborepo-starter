/** Set in the tab's session storage once the user disconnects; no automatic reconnect while it is. */
const DISCONNECTED_KEY = 'wallet:disconnected';

/** The wallet last connected, by `rdns` (or `injected`); picks which wallet to reconnect. Never an address. */
const LAST_WALLET_KEY = 'wallet:last';

/** Runs `access` on the storage, which may be missing or throw (private modes, SSR). */
function attempt<T>(access: () => T, fallback: T): T {
  try {
    return typeof window === 'undefined' ? fallback : access();
  } catch {
    return fallback;
  }
}

export const isDisconnectedFlagSet = () =>
  attempt(() => window.sessionStorage.getItem(DISCONNECTED_KEY) === '1', false);

export const setDisconnectedFlag = () =>
  attempt(() => window.sessionStorage.setItem(DISCONNECTED_KEY, '1'), undefined);

export const clearDisconnectedFlag = () =>
  attempt(() => window.sessionStorage.removeItem(DISCONNECTED_KEY), undefined);

export const readLastWallet = () =>
  attempt(() => window.localStorage.getItem(LAST_WALLET_KEY), null);

export const rememberWallet = (key: string) =>
  attempt(() => window.localStorage.setItem(LAST_WALLET_KEY, key), undefined);
