import { useWallet, WalletProvider } from '@/components/Wallet/WalletProvider';
import { loadTheme } from '../../helpers/loadTheme';
import { act, render, screen, userEvent, waitFor } from '../../testUtils';
import { ALICE, BOB } from '../../helpers/fixtures';
import { announce, announceOnRequest, fakeWallet, stopAnnouncing } from '../../helpers/fakeWallet';

const GRACE_MS = 800;
const OTHER_INFO = { uuid: 'u2', name: 'Other Wallet', icon: '', rdns: 'com.example.wallet' };

function Probe() {
  const { state, wallets, address, connect, disconnect, linkQueryParams } = useWallet();
  return (
    <>
      <p data-testid='status'>{state.status.kind}</p>
      <p data-testid='address'>{address}</p>
      <p data-testid='link-query-params'>{JSON.stringify(linkQueryParams)}</p>
      <button type='button' onClick={() => connect()}>
        choose
      </button>
      {wallets.map(({ info }) => (
        <button key={info.id} type='button' onClick={() => connect(info.id)}>
          {info.name}
        </button>
      ))}
      <button type='button' onClick={disconnect}>
        disconnect
      </button>
    </>
  );
}

const mount = (linkQueryParams?: readonly string[]) =>
  render(
    <WalletProvider linkQueryParams={linkQueryParams}>
      <Probe />
    </WalletProvider>,
  );

const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

/** Mounts and lets the detection grace pass. */
const mountDetected = async () => {
  vi.useFakeTimers();
  const view = mount();
  advance(GRACE_MS);
  vi.useRealTimers();
  return view;
};

const status = () => screen.getByTestId('status');
const address = () => screen.getByTestId('address');
const click = (name: string) => userEvent.click(screen.getByRole('button', { name }));

const storedValues = (storage: Storage) =>
  Array.from({ length: storage.length }, (_, index) => storage.getItem(storage.key(index)!));

describe('WalletProvider', () => {
  beforeAll(loadTheme);

  afterEach(() => {
    stopAnnouncing();
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.useRealTimers();
  });

  it('is missing once the grace passes without a wallet, and idle if one announces later', () => {
    vi.useFakeTimers();
    mount();

    advance(GRACE_MS - 1);
    expect(status()).toHaveTextContent('detecting');

    advance(1);
    expect(status()).toHaveTextContent('missing');

    act(() => {
      announce(fakeWallet().provider);
    });
    expect(status()).toHaveTextContent('idle');
  });

  it('chooses, then connects and remembers the wallet but never the address', async () => {
    announceOnRequest(fakeWallet().provider);
    await mountDetected();

    await click('choose');
    expect(status()).toHaveTextContent('choosing');

    await click('MetaMask');
    await waitFor(() => expect(status()).toHaveTextContent('connected'));
    expect(address().textContent).toBe(ALICE);
    expect(window.localStorage.getItem('wallet:last')).toBe('io.metamask');
    const stored = [
      ...storedValues(window.localStorage),
      ...storedValues(window.sessionStorage),
    ].join();
    expect(stored.toLowerCase()).not.toContain(ALICE.toLowerCase());
  });

  it.each([
    ['rejected', 'a declined request', { code: 4001, message: 'User rejected the request.' }],
    ['failed', 'any other error', new Error('boom')],
  ])('is %s after %s', async (kind, _label, error) => {
    const wallet = fakeWallet();
    wallet.requestAccounts.mockRejectedValue(error);
    announceOnRequest(wallet.provider);
    await mountDetected();

    await click('MetaMask');

    await waitFor(() => expect(status()).toHaveTextContent(kind));
  });

  it('reconnects the remembered wallet without prompting, and asks no other', async () => {
    window.localStorage.setItem('wallet:last', OTHER_INFO.rdns);
    const first = fakeWallet({ permitted: true });
    const remembered = fakeWallet({ permitted: true });
    announceOnRequest(first.provider);
    announceOnRequest(remembered.provider, OTHER_INFO);

    mount();

    await waitFor(() => expect(status()).toHaveTextContent('connected'));
    expect(address().textContent).toBe(ALICE);
    expect(remembered.methods()).toEqual(['eth_accounts']);
    expect(first.methods()).toEqual([]);
  });

  it('reconnects none of several wallets when it remembers none', async () => {
    const wallets = [fakeWallet({ permitted: true }), fakeWallet({ permitted: true })];
    announceOnRequest(wallets[0].provider);
    announceOnRequest(wallets[1].provider, OTHER_INFO);

    await mountDetected();

    expect(status()).toHaveTextContent('idle');
    expect(wallets.flatMap((wallet) => wallet.methods())).toEqual([]);
  });

  it('disconnects, and does not reconnect in the same tab until it is connected again', async () => {
    const wallet = fakeWallet({ permitted: true });
    announceOnRequest(wallet.provider);
    const view = await mountDetected();
    await waitFor(() => expect(status()).toHaveTextContent('connected'));

    await click('disconnect');

    expect(status()).toHaveTextContent('idle');
    expect(wallet.methods()).toContain('wallet_revokePermissions');
    expect(window.sessionStorage.getItem('wallet:disconnected')).toBe('1');

    view.unmount();
    const asked = wallet.methods().length;
    await mountDetected();

    expect(status()).toHaveTextContent('idle');
    expect(address()).toBeEmptyDOMElement();
    expect(wallet.methods()).toHaveLength(asked);

    await click('MetaMask');
    await waitFor(() => expect(status()).toHaveTextContent('connected'));
    expect(window.sessionStorage.getItem('wallet:disconnected')).toBeNull();
  });

  it('does not bring back a disconnected wallet after another one was declined', async () => {
    window.localStorage.setItem('wallet:last', 'io.metamask');
    // It still permits the site after the disconnect, like a wallet that cannot revoke.
    const disconnected = fakeWallet({ permitted: true });
    const declined = fakeWallet();
    declined.requestAccounts.mockRejectedValue({ code: 4001, message: 'User rejected.' });
    announceOnRequest(disconnected.provider);
    announceOnRequest(declined.provider, OTHER_INFO);
    const view = await mountDetected();
    await waitFor(() => expect(status()).toHaveTextContent('connected'));
    await click('disconnect');
    await click('Other Wallet');
    await waitFor(() => expect(status()).toHaveTextContent('rejected'));

    view.unmount();
    const asked = disconnected.methods().length;
    await mountDetected();

    expect(status()).toHaveTextContent('idle');
    expect(disconnected.methods()).toHaveLength(asked);
  });

  it('follows the account the wallet switches to, and goes idle on an empty list', async () => {
    const wallet = fakeWallet();
    announceOnRequest(wallet.provider);
    await mountDetected();
    await click('MetaMask');
    await waitFor(() => expect(status()).toHaveTextContent('connected'));

    wallet.emitAccounts([BOB.toLowerCase()]);
    expect(address().textContent).toBe(BOB);

    wallet.emitAccounts([]);
    expect(status()).toHaveTextContent('idle');
  });

  it('drops a connect answer that arrives after it unmounted', async () => {
    const wallet = fakeWallet();
    let answer: (accounts: string[]) => void = () => {};
    wallet.requestAccounts.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    announceOnRequest(wallet.provider);
    const view = await mountDetected();
    await click('MetaMask');
    expect(status()).toHaveTextContent('connecting');

    view.unmount();
    await act(async () => answer([ALICE]));

    expect(window.localStorage.getItem('wallet:last')).toBeNull();
  });

  it.each([
    ['an empty list by default', undefined, '[]'],
    ['the given parameters', ['ref'], '["ref"]'],
  ])('shares %s as linkQueryParams', (_label, linkQueryParams, expected) => {
    mount(linkQueryParams);

    expect(screen.getByTestId('link-query-params').textContent).toBe(expected);
  });
});
