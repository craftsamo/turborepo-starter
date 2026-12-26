import { WalletProvider } from '@/components/Wallet';
import { forgetTransactions } from '@/components/Wallet/transaction/store';
import { WalletDemo } from '../../../../app/(app)/(wallet)/showcase/wallet/_components';
import { announceOnRequest, fakeWallet, stopAnnouncing } from '../../../helpers/fakeWallet';
import { ALICE, BOB } from '../../../helpers/fixtures';
import { loadTheme } from '../../../helpers/loadTheme';
import { act, fireEvent, render, screen, waitFor } from '../../../testUtils';

/** `fetch` answering with one ether, for one account only when `account` is given. */
const answerBalances = (account?: string) =>
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, { body }: { body: string }) =>
      account && JSON.parse(body).address !== account
        ? new Promise(() => {})
        : Promise.resolve({
            ok: true,
            json: async () => ({ eth: '1000000000000000000', weth: '0' }),
          }),
    ),
  );

/** Renders the demo with a wallet that reconnects to ALICE by itself. */
const renderConnected = async () => {
  const wallet = fakeWallet({ permitted: true });
  announceOnRequest(wallet.provider);
  render(
    <WalletProvider>
      <WalletDemo />
    </WalletProvider>,
  );
  await waitFor(() => expect(balanceOf('ETH')).toHaveTextContent('1'));
  return wallet;
};

const wrapButton = () => screen.getByRole('button', { name: 'Wrap 0.0001 ETH' });
const balanceOf = (symbol: string) =>
  screen.getByText(symbol, { selector: 'dt' }).nextElementSibling;

describe('WalletDemo', () => {
  beforeAll(loadTheme);

  afterEach(() => {
    stopAnnouncing();
    forgetTransactions();
    vi.unstubAllGlobals();
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('shows each account its own transaction, and sends no second one', async () => {
    answerBalances();
    const wallet = await renderConnected();
    wallet.receipt.mockResolvedValue(null);
    await act(async () => void fireEvent.click(wrapButton()));
    expect(screen.getByText('Sent. Waiting for it to confirm.')).toBeInTheDocument();

    wallet.emitAccounts([BOB]);
    expect(screen.queryByText('Sent. Waiting for it to confirm.')).not.toBeInTheDocument();
    expect(wrapButton()).not.toHaveAttribute('aria-disabled');

    wallet.emitAccounts([ALICE]);
    expect(screen.getByText('Sent. Waiting for it to confirm.')).toBeInTheDocument();
    await act(async () => void fireEvent.click(wrapButton()));
    expect(wallet.sendTransaction).toHaveBeenCalledTimes(1);
  });

  it('does not show the balances of one account to another', async () => {
    answerBalances(ALICE);
    const wallet = await renderConnected();

    wallet.emitAccounts([BOB]);

    expect(screen.getByText(BOB)).toBeInTheDocument();
    expect(balanceOf('ETH')).toHaveTextContent('Reading the balance');
  });
});
