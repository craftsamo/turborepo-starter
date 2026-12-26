import type { EIP1193Provider } from 'viem';

import { watchWallets } from '@/components/Wallet/eip6963';
import type { DetectedWallet } from '@/components/Wallet/types';

const fakeProvider = (flags: Record<string, unknown> = {}) =>
  ({
    request: vi.fn(),
    on: vi.fn(),
    removeListener: vi.fn(),
    ...flags,
  }) as unknown as EIP1193Provider;

/** Answers the page's request with these wallets, like wallets do. */
const announceOnRequest = (
  wallets: Array<{ uuid: string; name: string; rdns: string; provider: EIP1193Provider }>,
) => {
  const announce = () => {
    for (const { provider, ...info } of wallets) {
      window.dispatchEvent(
        new CustomEvent('eip6963:announceProvider', {
          detail: { info: { ...info, icon: 'data:image/svg+xml,<svg/>' }, provider },
        }),
      );
    }
  };
  window.addEventListener('eip6963:requestProvider', announce);
  return () => window.removeEventListener('eip6963:requestProvider', announce);
};

const setEthereum = (provider: EIP1193Provider | undefined) => {
  Object.defineProperty(window, 'ethereum', {
    value: provider,
    configurable: true,
    writable: true,
  });
};

describe('watchWallets', () => {
  const cleanups: Array<() => void> = [];
  const watch = () => {
    const onChange = vi.fn<(wallets: DetectedWallet[]) => void>();
    cleanups.push(watchWallets(onChange));
    const latest = () => onChange.mock.calls.at(-1)?.[0];
    return { onChange, latest };
  };

  afterEach(() => {
    cleanups.splice(0).forEach((cleanup) => cleanup());
    setEthereum(undefined);
  });

  it('reports nothing when there is no wallet', () => {
    const { onChange } = watch();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('lists announced wallets in announcement order', () => {
    const metamask = fakeProvider();
    const phantom = fakeProvider();
    cleanups.push(
      announceOnRequest([
        { uuid: 'u1', name: 'MetaMask', rdns: 'io.metamask', provider: metamask },
        { uuid: 'u2', name: 'Phantom', rdns: 'app.phantom', provider: phantom },
      ]),
    );

    const { latest } = watch();

    expect(latest()?.map(({ info }) => info)).toEqual([
      { id: 'u1', name: 'MetaMask', icon: 'data:image/svg+xml,<svg/>', rdns: 'io.metamask' },
      { id: 'u2', name: 'Phantom', icon: 'data:image/svg+xml,<svg/>', rdns: 'app.phantom' },
    ]);
    expect(latest()?.[1]?.provider).toBe(phantom);
  });

  it('keeps the first announcement of a repeated rdns', () => {
    const first = fakeProvider();
    cleanups.push(
      announceOnRequest([
        { uuid: 'u1', name: 'MetaMask', rdns: 'io.metamask', provider: first },
        { uuid: 'u2', name: 'MetaMask again', rdns: 'io.metamask', provider: fakeProvider() },
      ]),
    );

    const { latest } = watch();

    expect(latest()).toHaveLength(1);
    expect(latest()?.[0]?.provider).toBe(first);
  });

  it('falls back to the uuid to dedupe wallets without an rdns', () => {
    cleanups.push(
      announceOnRequest([
        { uuid: 'u1', name: 'One', rdns: '', provider: fakeProvider() },
        { uuid: 'u1', name: 'One again', rdns: '', provider: fakeProvider() },
        { uuid: 'u2', name: 'Two', rdns: '', provider: fakeProvider() },
      ]),
    );

    const { latest } = watch();

    expect(latest()?.map(({ info }) => info.id)).toEqual(['u1', 'u2']);
    expect(latest()?.[0]?.info.rdns).toBeNull();
  });

  it('picks up a wallet that announces later', () => {
    const { latest } = watch();
    window.dispatchEvent(
      new CustomEvent('eip6963:announceProvider', {
        detail: {
          info: { uuid: 'u1', name: 'Late', icon: '', rdns: 'late.wallet' },
          provider: fakeProvider(),
        },
      }),
    );

    expect(latest()?.[0]?.info).toEqual({
      id: 'u1',
      name: 'Late',
      icon: null,
      rdns: 'late.wallet',
    });
  });

  describe('the window.ethereum fallback', () => {
    it.each([
      ['MetaMask', { isMetaMask: true }, 'MetaMask', 'io.metamask'],
      [
        'Phantom, which also claims to be MetaMask',
        { isMetaMask: true, isPhantom: true },
        'Phantom',
        'app.phantom',
      ],
      ['Phantom', { isPhantom: true }, 'Phantom', 'app.phantom'],
      [
        'Rabby, which claims to be MetaMask',
        { isMetaMask: true, isRabby: true },
        'Rabby Wallet',
        'io.rabby',
      ],
      ['an unknown wallet', {}, null, null],
      // Not naming these MetaMask keeps the way to the real MetaMask open.
      [
        'Brave Wallet, which claims to be MetaMask',
        { isMetaMask: true, isBraveWallet: true },
        null,
        null,
      ],
      [
        'MetaMask itself in Brave',
        { isMetaMask: true, isBraveWallet: true, _events: {}, _state: {} },
        'MetaMask',
        'io.metamask',
      ],
      [
        'Coinbase Wallet, which can claim to be MetaMask',
        { isMetaMask: true, isCoinbaseWallet: true },
        null,
        null,
      ],
    ])('names %s', (_label, flags, name, rdns) => {
      const provider = fakeProvider(flags);
      setEthereum(provider);

      const { latest } = watch();

      expect(latest()).toEqual([{ info: { id: 'injected', name, icon: null, rdns }, provider }]);
    });

    it('is used only while nothing was announced', () => {
      const announced = fakeProvider();
      setEthereum(fakeProvider({ isMetaMask: true }));
      cleanups.push(
        announceOnRequest([
          { uuid: 'u1', name: 'MetaMask', rdns: 'io.metamask', provider: announced },
        ]),
      );

      const { latest } = watch();

      expect(latest()).toHaveLength(1);
      expect(latest()?.[0]?.info.id).toBe('u1');
    });

    it('is dropped once a wallet announces', () => {
      setEthereum(fakeProvider());
      const { latest } = watch();
      expect(latest()?.[0]?.info.id).toBe('injected');

      window.dispatchEvent(
        new CustomEvent('eip6963:announceProvider', {
          detail: {
            info: { uuid: 'u1', name: 'Late', icon: '', rdns: 'late.wallet' },
            provider: fakeProvider(),
          },
        }),
      );

      expect(latest()?.map(({ info }) => info.id)).toEqual(['u1']);
    });

    it('is found when injected late, on ethereum#initialized', () => {
      const { onChange, latest } = watch();
      expect(onChange).not.toHaveBeenCalled();

      setEthereum(fakeProvider({ isMetaMask: true }));
      window.dispatchEvent(new Event('ethereum#initialized'));

      expect(latest()?.[0]?.info).toMatchObject({ id: 'injected', name: 'MetaMask' });
    });

    it('does not report an unchanged list again', () => {
      setEthereum(fakeProvider());
      const { onChange } = watch();

      window.dispatchEvent(new Event('ethereum#initialized'));

      expect(onChange).toHaveBeenCalledTimes(1);
    });
  });

  it('stops reporting after unsubscribing', () => {
    const onChange = vi.fn();
    const stop = watchWallets(onChange);
    stop();

    window.dispatchEvent(
      new CustomEvent('eip6963:announceProvider', {
        detail: {
          info: { uuid: 'u1', name: 'Late', icon: '', rdns: 'late.wallet' },
          provider: fakeProvider(),
        },
      }),
    );

    expect(onChange).not.toHaveBeenCalled();
  });
});
