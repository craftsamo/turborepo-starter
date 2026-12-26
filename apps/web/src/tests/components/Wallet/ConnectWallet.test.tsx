import { useRef } from 'react';
import { ConnectWallet } from '@/components/Wallet/ConnectWallet';
import { WalletProvider } from '@/components/Wallet/WalletProvider';
import { loadTheme } from '../../helpers/loadTheme';
import { act, render, screen, userEvent, waitFor, within } from '../../testUtils';
import { ALICE } from '../../helpers/fixtures';
import { announceOnRequest, fakeWallet, stopAnnouncing } from '../../helpers/fakeWallet';

const GRACE_MS = 800;
const OTHER_INFO = { uuid: 'u2', name: 'Other Wallet', icon: '', rdns: 'com.example.wallet' };

function Page() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  return (
    <WalletProvider>
      <h2 ref={headingRef} tabIndex={-1}>
        Account
      </h2>
      <ConnectWallet focusFallbackRef={headingRef} />
    </WalletProvider>
  );
}

/** Mounts and lets the detection grace pass. */
const mountDetected = () => {
  vi.useFakeTimers();
  render(<Page />);
  act(() => void vi.advanceTimersByTime(GRACE_MS));
  vi.useRealTimers();
};

const connectButton = () => screen.getByRole('button', { name: 'Connect wallet' });

const openChooser = async () => {
  await userEvent.click(connectButton());
  return screen.findByRole('dialog');
};

const pick = async (name: string) => {
  const dialog = await openChooser();
  await userEvent.click(within(dialog).getByRole('button', { name }));
};

const otherWallets = (dialog: HTMLElement) =>
  within(dialog).getByText('Get another wallet').closest('details')!;

const linkNames = (element: HTMLElement) =>
  within(element)
    .getAllByRole('link', { hidden: true })
    .map((link) => link.textContent);

describe('ConnectWallet', () => {
  beforeAll(loadTheme);

  afterEach(() => {
    stopAnnouncing();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.sessionStorage.clear();
    vi.useRealTimers();
  });

  it('is busy while detecting, and says when no wallet was found', () => {
    vi.useFakeTimers();
    render(<Page />);

    expect(connectButton()).toHaveAttribute('aria-busy', 'true');
    expect(connectButton()).toHaveAttribute('aria-disabled', 'true');

    act(() => void vi.advanceTimersByTime(GRACE_MS));

    expect(screen.getByText('No wallet found')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Connect wallet' })).not.toBeInTheDocument();
  });

  it('lists the wallets, and gives focus back when canceled with Escape', async () => {
    announceOnRequest(fakeWallet().provider);
    announceOnRequest(fakeWallet().provider, OTHER_INFO);
    mountDetected();

    const dialog = await openChooser();
    expect(within(dialog).getByRole('button', { name: 'MetaMask' })).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Other Wallet' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(connectButton()).toHaveFocus());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('does not name a wallet that only claims to be MetaMask, and links to the real one', async () => {
    const { provider } = fakeWallet();
    vi.stubGlobal('ethereum', Object.assign(provider, { isMetaMask: true, isBraveWallet: true }));
    mountDetected();

    const dialog = await openChooser();

    expect(within(dialog).getByRole('button', { name: 'Browser wallet' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('button', { name: 'MetaMask' })).not.toBeInTheDocument();
    expect(linkNames(otherWallets(dialog))).toContain('Get MetaMask');
  });

  it('shows the connected address and moves focus to the fallback', async () => {
    announceOnRequest(fakeWallet().provider);
    mountDetected();

    await pick('MetaMask');

    expect(await screen.findByText('0xf39F…2266')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByText(ALICE)).not.toHaveAttribute('aria-hidden');
    expect(screen.getByText('Connected with MetaMask')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Account' })).toHaveFocus());
  });

  it('returns to the connect button, focused, after disconnecting', async () => {
    announceOnRequest(fakeWallet().provider);
    mountDetected();
    await pick('MetaMask');

    await userEvent.click(await screen.findByRole('button', { name: 'Disconnect wallet' }));

    await waitFor(() => expect(connectButton()).toHaveFocus());
    expect(screen.queryByText(ALICE)).not.toBeInTheDocument();
  });

  it('says a declined connection was canceled, and allows another try', async () => {
    const wallet = fakeWallet();
    wallet.requestAccounts.mockRejectedValueOnce({ code: 4001, message: 'User rejected.' });
    announceOnRequest(wallet.provider);
    mountDetected();

    await pick('MetaMask');
    expect(await screen.findByText('The connection was canceled.')).toBeInTheDocument();
    expect(connectButton()).not.toHaveAttribute('aria-disabled');

    await pick('MetaMask');
    expect(await screen.findByText(ALICE)).toBeInTheDocument();
  });

  it('asks nothing more on a second press while connecting', async () => {
    const wallet = fakeWallet();
    wallet.requestAccounts.mockReturnValue(new Promise(() => {}));
    announceOnRequest(wallet.provider);
    mountDetected();
    await pick('MetaMask');
    expect(screen.getByText('Approve the connection in your wallet.')).toBeInTheDocument();
    await waitFor(() => expect(connectButton()).toHaveAttribute('aria-busy', 'true'));

    await userEvent.click(connectButton());

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(wallet.requestAccounts).toHaveBeenCalledTimes(1);
  });

  it('keeps the other wallets closed next to a known one, without listing it', async () => {
    announceOnRequest(fakeWallet().provider);
    mountDetected();

    const section = otherWallets(await openChooser());

    expect(section).not.toHaveAttribute('open');
    expect(linkNames(section)).toEqual(['Get Phantom', 'Get Rabby Wallet']);
  });

  it('opens the other wallets when only an unknown one is present', async () => {
    announceOnRequest(fakeWallet().provider, OTHER_INFO);
    mountDetected();

    const section = otherWallets(await openChooser());

    expect(section).toHaveAttribute('open');
    expect(linkNames(section)).toEqual(['Get MetaMask', 'Get Phantom', 'Get Rabby Wallet']);
  });
});
