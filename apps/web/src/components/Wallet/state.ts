import type { Address } from 'viem';
import type { WalletInfo } from './types';

/** Where the wallet connection stands. */
export type WalletStatus =
  /** The first moments after mount, before deciding that there is no wallet. */
  | { kind: 'detecting' }
  /** No wallet was found (neither EIP-6963 nor `window.ethereum`). */
  | { kind: 'missing' }
  /** Not connected. */
  | { kind: 'idle' }
  /** The user is picking which wallet to connect. */
  | { kind: 'choosing' }
  | { kind: 'connecting'; walletId: string }
  /** The user declined the connection (EIP-1193 code 4001). */
  | { kind: 'rejected' }
  /** The connection failed for any other reason. */
  | { kind: 'failed' }
  | { kind: 'connected'; walletId: string; address: Address };

export interface WalletState {
  wallets: WalletInfo[];
  status: WalletStatus;
}

export type WalletAction =
  | { type: 'walletsChanged'; wallets: WalletInfo[] }
  | { type: 'graceEnded' }
  | { type: 'chooseRequested' }
  | { type: 'chooseCancelled' }
  | { type: 'connectStarted'; walletId: string }
  | { type: 'connectSucceeded'; walletId: string; address: Address }
  | { type: 'connectRejected' }
  | { type: 'connectFailed' }
  /** A wallet that was already permitted shared its account again, without a prompt. */
  | { type: 'restored'; walletId: string; address: Address }
  /** The connected wallet's accounts changed; `undefined` is an empty list (locked). */
  | { type: 'accountsChanged'; address: Address | undefined }
  /** The wallet the page is connected or connecting to is no longer in the list. */
  | { type: 'walletGone' }
  | { type: 'disconnected' };

export const initialWalletState: WalletState = { wallets: [], status: { kind: 'detecting' } };

/** The status a list of wallets settles on while no connection is held. */
const settled = (wallets: WalletInfo[]): WalletStatus =>
  wallets.length > 0 ? { kind: 'idle' } : { kind: 'missing' };

/** Whether the user may start a connection from `status`. */
export const canConnect = ({ kind }: WalletStatus) =>
  kind === 'idle' || kind === 'rejected' || kind === 'failed' || kind === 'choosing';

export function walletReducer(state: WalletState, action: WalletAction): WalletState {
  const { status } = state;

  switch (action.type) {
    case 'walletsChanged': {
      const next = { ...state, wallets: action.wallets };
      const empty = action.wallets.length === 0;
      if (status.kind === 'missing' && !empty) return { ...next, status: { kind: 'idle' } };
      if (
        (status.kind === 'idle' || status.kind === 'rejected' || status.kind === 'failed') &&
        empty
      ) {
        return { ...next, status: { kind: 'missing' } };
      }
      // The chooser stays useful with one wallet; only an empty list leaves it.
      if (status.kind === 'choosing' && empty) {
        return { ...next, status: settled(action.wallets) };
      }
      return next;
    }
    case 'graceEnded':
      return status.kind === 'detecting' ? { ...state, status: settled(state.wallets) } : state;
    case 'chooseRequested':
      return canConnect(status) ? { ...state, status: { kind: 'choosing' } } : state;
    case 'chooseCancelled':
      return status.kind === 'choosing' ? { ...state, status: { kind: 'idle' } } : state;
    case 'connectStarted':
      return canConnect(status)
        ? { ...state, status: { kind: 'connecting', walletId: action.walletId } }
        : state;
    case 'connectSucceeded':
      return status.kind === 'connecting' && status.walletId === action.walletId
        ? {
            ...state,
            status: { kind: 'connected', walletId: action.walletId, address: action.address },
          }
        : state;
    case 'connectRejected':
      return status.kind === 'connecting' ? { ...state, status: { kind: 'rejected' } } : state;
    case 'connectFailed':
      return status.kind === 'connecting' ? { ...state, status: { kind: 'failed' } } : state;
    case 'restored':
      return status.kind === 'detecting' || status.kind === 'idle'
        ? {
            ...state,
            status: { kind: 'connected', walletId: action.walletId, address: action.address },
          }
        : state;
    case 'accountsChanged':
      if (status.kind !== 'connected') return state;
      return {
        ...state,
        status: action.address
          ? { kind: 'connected', walletId: status.walletId, address: action.address }
          : { kind: 'idle' },
      };
    case 'walletGone':
      return status.kind === 'connected' || status.kind === 'connecting'
        ? { ...state, status: settled(state.wallets) }
        : state;
    case 'disconnected':
      return status.kind === 'connected' ? { ...state, status: { kind: 'idle' } } : state;
  }
}
