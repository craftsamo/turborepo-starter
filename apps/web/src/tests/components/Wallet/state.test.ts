import {
  canConnect,
  initialWalletState,
  walletReducer,
  type WalletAction,
  type WalletState,
  type WalletStatus,
} from '@/components/Wallet/state';
import type { WalletInfo } from '@/components/Wallet/types';
import { ALICE, BOB } from '../../helpers/fixtures';

const wallet = (id: string): WalletInfo => ({ id, name: id, icon: null, rdns: `rdns.${id}` });
const one = [wallet('a')];
const two = [wallet('a'), wallet('b')];

const run = (state: WalletState, ...actions: WalletAction[]) =>
  actions.reduce(walletReducer, state);
const at = (status: WalletStatus, wallets: WalletInfo[] = one): WalletState => ({
  wallets,
  status,
});

describe('walletReducer', () => {
  describe('detection', () => {
    it('starts detecting with no wallets', () => {
      expect(initialWalletState).toEqual({ wallets: [], status: { kind: 'detecting' } });
    });

    it('stays detecting while wallets show up, until the grace ends', () => {
      const state = run(initialWalletState, { type: 'walletsChanged', wallets: one });
      expect(state.status.kind).toBe('detecting');
      expect(state.wallets).toEqual(one);
      expect(run(state, { type: 'graceEnded' }).status.kind).toBe('idle');
    });

    it('decides there is no wallet when the grace ends empty', () => {
      expect(run(initialWalletState, { type: 'graceEnded' }).status.kind).toBe('missing');
    });

    it('ignores a late grace end once past detecting', () => {
      const state = at({ kind: 'connected', walletId: 'a', address: ALICE });
      expect(run(state, { type: 'graceEnded' })).toBe(state);
    });

    it('moves from missing to idle when a wallet appears', () => {
      const state = run(initialWalletState, { type: 'graceEnded' });
      expect(run(state, { type: 'walletsChanged', wallets: one }).status.kind).toBe('idle');
    });

    it.each(['idle', 'rejected', 'failed'] as const)(
      'moves from %s to missing when the list becomes empty',
      (kind) => {
        const state = run(at({ kind }), { type: 'walletsChanged', wallets: [] });
        expect(state.status.kind).toBe('missing');
      },
    );

    it('leaves the chooser only when no wallet remains', () => {
      expect(
        run(at({ kind: 'choosing' }, two), { type: 'walletsChanged', wallets: one }).status.kind,
      ).toBe('choosing');
      expect(
        run(at({ kind: 'choosing' }, two), { type: 'walletsChanged', wallets: [] }).status.kind,
      ).toBe('missing');
      expect(
        run(at({ kind: 'choosing' }, two), {
          type: 'walletsChanged',
          wallets: [...two, wallet('c')],
        }).status.kind,
      ).toBe('choosing');
    });
  });

  describe('connecting', () => {
    it('chooses, and goes back from the chooser', () => {
      const chosen = run(at({ kind: 'idle' }, two), { type: 'chooseRequested' });
      expect(chosen.status.kind).toBe('choosing');
      expect(run(chosen, { type: 'chooseCancelled' }).status.kind).toBe('idle');
    });

    it('connects: started, then succeeded', () => {
      const state = run(
        at({ kind: 'idle' }),
        { type: 'connectStarted', walletId: 'a' },
        { type: 'connectSucceeded', walletId: 'a', address: ALICE },
      );
      expect(state.status).toEqual({ kind: 'connected', walletId: 'a', address: ALICE });
    });

    it('ignores a second connect while connecting', () => {
      const connecting = run(at({ kind: 'idle' }, two), { type: 'connectStarted', walletId: 'a' });
      expect(run(connecting, { type: 'connectStarted', walletId: 'b' })).toBe(connecting);
      expect(run(connecting, { type: 'chooseRequested' })).toBe(connecting);
    });

    it('ignores a result for another wallet than the one connecting', () => {
      const connecting = at({ kind: 'connecting', walletId: 'a' }, two);
      const state = run(connecting, { type: 'connectSucceeded', walletId: 'b', address: ALICE });
      expect(state).toBe(connecting);
    });

    it('ignores a connect result that arrives after a disconnect', () => {
      const idle = at({ kind: 'idle' });
      expect(run(idle, { type: 'connectSucceeded', walletId: 'a', address: ALICE })).toBe(idle);
      expect(run(idle, { type: 'connectRejected' })).toBe(idle);
      expect(run(idle, { type: 'connectFailed' })).toBe(idle);
    });

    it('records a rejection and a failure, and connects again from either', () => {
      const connecting = at({ kind: 'connecting', walletId: 'a' });
      const rejected = run(connecting, { type: 'connectRejected' });
      const failed = run(connecting, { type: 'connectFailed' });
      expect(rejected.status.kind).toBe('rejected');
      expect(failed.status.kind).toBe('failed');
      expect(run(rejected, { type: 'connectStarted', walletId: 'a' }).status.kind).toBe(
        'connecting',
      );
      expect(run(failed, { type: 'connectStarted', walletId: 'a' }).status.kind).toBe('connecting');
    });

    it('does not start a connection while detecting, missing or connected', () => {
      for (const kind of ['detecting', 'missing'] as const) {
        const state = at({ kind });
        expect(run(state, { type: 'connectStarted', walletId: 'a' })).toBe(state);
        expect(canConnect(state.status)).toBe(false);
      }
      const connected = at({ kind: 'connected', walletId: 'a', address: ALICE });
      expect(run(connected, { type: 'connectStarted', walletId: 'a' })).toBe(connected);
    });
  });

  describe('restoring a connection', () => {
    it('connects silently from detecting or idle', () => {
      for (const kind of ['detecting', 'idle'] as const) {
        const state = run(at({ kind }), { type: 'restored', walletId: 'a', address: ALICE });
        expect(state.status).toEqual({ kind: 'connected', walletId: 'a', address: ALICE });
      }
    });

    it('does not override a connection the user is making', () => {
      const connecting = at({ kind: 'connecting', walletId: 'b' }, two);
      expect(run(connecting, { type: 'restored', walletId: 'a', address: ALICE })).toBe(connecting);
    });
  });

  describe('while connected', () => {
    const connected = at({ kind: 'connected', walletId: 'a', address: ALICE });

    it('replaces the address when the account switches', () => {
      expect(run(connected, { type: 'accountsChanged', address: BOB }).status).toEqual({
        kind: 'connected',
        walletId: 'a',
        address: BOB,
      });
    });

    it('goes idle, not missing, when the wallet locks', () => {
      expect(run(connected, { type: 'accountsChanged', address: undefined }).status.kind).toBe(
        'idle',
      );
    });

    it('ignores account changes when not connected', () => {
      const idle = at({ kind: 'idle' });
      expect(run(idle, { type: 'accountsChanged', address: BOB })).toBe(idle);
    });

    it('goes idle on disconnect', () => {
      expect(run(connected, { type: 'disconnected' }).status.kind).toBe('idle');
    });

    it('settles on missing or idle when the wallet disappears', () => {
      expect(
        run(connected, { type: 'walletsChanged', wallets: [] }, { type: 'walletGone' }).status.kind,
      ).toBe('missing');
      expect(
        run(connected, { type: 'walletsChanged', wallets: [wallet('b')] }, { type: 'walletGone' })
          .status.kind,
      ).toBe('idle');
    });

    it('keeps the connection while the list changes around its wallet', () => {
      const state = run(connected, { type: 'walletsChanged', wallets: two });
      expect(state.status.kind).toBe('connected');
    });
  });
});
