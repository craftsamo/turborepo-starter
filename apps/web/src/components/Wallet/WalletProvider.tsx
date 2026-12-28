'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getAddress, isAddress, type Address, type EIP1193Provider } from 'viem';
import { INJECTED_WALLET_ID, walletKey, watchWallets } from './eip6963';
import { currentAccount, isUserRejection, requestAccount, revokePermissions } from './provider';
import { canConnect, initialWalletState, walletReducer, type WalletState } from './state';
import {
  clearDisconnectedFlag,
  isDisconnectedFlagSet,
  readLastWallet,
  rememberWallet,
  setDisconnectedFlag,
} from './storage';
import type { DetectedWallet } from './types';

/** How long to wait for a wallet to announce itself before deciding there is none. */
const DETECTION_GRACE_MS = 800;

const NO_LINK_QUERY_PARAMS: readonly string[] = [];

interface WalletContextValue {
  state: WalletState;
  /** The wallets in the browser, with their providers. */
  wallets: DetectedWallet[];
  /** The connected account; `null` while nothing is connected. */
  address: Address | null;
  /** The provider of the connected wallet; `null` while nothing is connected. */
  provider: EIP1193Provider | null;
  /** Connects the wallet with `walletId`. Without an id, enters the step where the user chooses which one. */
  connect: (walletId?: string) => void;
  cancelChoose: () => void;
  disconnect: () => void;
  linkQueryParams: readonly string[];
}

interface WalletProviderProps {
  children: ReactNode;
  /**
   * Query parameters of the page to keep in the links that reopen it in a wallet app, such as a
   * referral code. All others are dropped: universal links can go through the wallets' own servers.
   */
  linkQueryParams?: readonly string[];
}

const WalletContext = createContext<WalletContextValue | null>(null);

/** The wallet connection held by the nearest `WalletProvider`. */
export function useWallet(): WalletContextValue {
  const value = useContext(WalletContext);
  if (!value) throw new Error('useWallet must be used inside WalletProvider');
  return value;
}

/**
 * Holds the wallet connection of the routes below it, so it carries on when the user moves between
 * them. It finds the injected wallets and, once per page load, reconnects without a prompt: the
 * wallet used last or, when none is remembered, the only one there, as long as that wallet still
 * permits this site and the user did not disconnect in this tab. It never asks for a signature, and
 * keeps the address in memory only.
 */
export function WalletProvider({
  children,
  linkQueryParams = NO_LINK_QUERY_PARAMS,
}: WalletProviderProps) {
  const [state, dispatch] = useReducer(walletReducer, initialWalletState);
  const [detected, setDetected] = useState<DetectedWallet[]>([]);

  const detecting = state.status.kind === 'detecting';
  const stateRef = useRef(state);
  const detectedRef = useRef(detected);
  const autoReconnectDone = useRef(false);
  /** Bumped whenever an async wallet result may no longer apply; a result of an older epoch is dropped. */
  const epoch = useRef(0);

  useEffect(() => {
    stateRef.current = state;
    detectedRef.current = detected;
  });

  useEffect(() => {
    const stopWatching = watchWallets((wallets) => {
      setDetected(wallets);
      dispatch({ type: 'walletsChanged', wallets: wallets.map(({ info }) => info) });
    });
    const grace = window.setTimeout(() => dispatch({ type: 'graceEnded' }), DETECTION_GRACE_MS);

    return () => {
      stopWatching();
      window.clearTimeout(grace);
      epoch.current += 1;
      autoReconnectDone.current = false;
    };
  }, []);

  useEffect(() => {
    if (autoReconnectDone.current || detected.length === 0) return;
    if (isDisconnectedFlagSet()) {
      autoReconnectDone.current = true;
      return;
    }
    const remembered = readLastWallet();
    const target = remembered
      ? detected.find(({ info }) => walletKey(info) === remembered)
      : detected.length === 1
        ? detected[0]
        : undefined;
    if (!target) return;
    // window.ethereum stands in only until an EIP-6963 wallet announces itself;
    // reconnecting through it early would be dropped when the announcement replaces it.
    if (target.info.id === INJECTED_WALLET_ID && detecting) return;

    autoReconnectDone.current = true;
    const startedAt = ++epoch.current;
    void currentAccount(target.provider).then((address) => {
      if (startedAt !== epoch.current || !address) return;
      dispatch({ type: 'restored', walletId: target.info.id, address });
    });
  }, [detected, detecting]);

  const { status } = state;
  const heldWalletId =
    status.kind === 'connected' || status.kind === 'connecting' ? status.walletId : null;

  useEffect(() => {
    if (heldWalletId === null || state.wallets.some(({ id }) => id === heldWalletId)) return;
    epoch.current += 1;
    dispatch({ type: 'walletGone' });
  }, [heldWalletId, state.wallets]);

  const address = status.kind === 'connected' ? status.address : null;
  const connectedProvider =
    status.kind === 'connected'
      ? detected.find(({ info }) => info.id === status.walletId)?.provider
      : undefined;

  useEffect(() => {
    if (!connectedProvider) return;
    const onAccountsChanged = (accounts: readonly string[]) => {
      const [account] = accounts;
      dispatch({
        type: 'accountsChanged',
        address: account && isAddress(account, { strict: false }) ? getAddress(account) : undefined,
      });
    };
    // EIP-1193 `disconnect` means the wallet lost its RPC connection, not that
    // the site lost access, so only the accounts are followed.
    connectedProvider.on('accountsChanged', onAccountsChanged);
    return () => connectedProvider.removeListener('accountsChanged', onAccountsChanged);
  }, [connectedProvider]);

  const connect = useCallback((walletId?: string) => {
    if (!canConnect(stateRef.current.status)) return;

    const wallets = detectedRef.current;
    if (walletId === undefined) {
      dispatch({ type: 'chooseRequested' });
      return;
    }
    const wallet = wallets.find(({ info }) => info.id === walletId);
    if (!wallet) return;
    autoReconnectDone.current = true;

    const startedAt = ++epoch.current;
    const { id } = wallet.info;
    dispatch({ type: 'connectStarted', walletId: id });
    requestAccount(wallet.provider).then(
      (address) => {
        if (startedAt !== epoch.current) return;
        if (!address) {
          dispatch({ type: 'connectFailed' });
          return;
        }
        rememberWallet(walletKey(wallet.info));
        // Not before: after a failed try, a reload must not bring back the wallet disconnected earlier.
        clearDisconnectedFlag();
        dispatch({ type: 'connectSucceeded', walletId: id, address });
      },
      (error: unknown) => {
        if (startedAt !== epoch.current) return;
        dispatch({ type: isUserRejection(error) ? 'connectRejected' : 'connectFailed' });
      },
    );
  }, []);

  const cancelChoose = useCallback(() => dispatch({ type: 'chooseCancelled' }), []);

  const disconnect = useCallback(() => {
    const { status: current } = stateRef.current;
    if (current.kind !== 'connected') return;
    const wallet = detectedRef.current.find(({ info }) => info.id === current.walletId);

    epoch.current += 1;
    setDisconnectedFlag();
    dispatch({ type: 'disconnected' });
    if (wallet) void revokePermissions(wallet.provider);
  }, []);

  const value = useMemo(
    () => ({
      state,
      wallets: detected,
      address,
      provider: connectedProvider ?? null,
      connect,
      cancelChoose,
      disconnect,
      linkQueryParams,
    }),
    [
      state,
      detected,
      address,
      connectedProvider,
      connect,
      cancelChoose,
      disconnect,
      linkQueryParams,
    ],
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
