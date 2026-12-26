import { forgetTransactions } from '@/components/Wallet/transaction/store';
import { WETH_ADDRESS } from '@/contracts/weth';
import { WethDemo } from '../../../../app/(app)/(wallet)/showcase/wallet/_components/WethDemo';
import { fakeWallet } from '../../../helpers/fakeWallet';
import { ALICE, HASH, SEPOLIA_HEX } from '../../../helpers/fixtures';
import { loadTheme } from '../../../helpers/loadTheme';
import { act, fireEvent, render, screen, waitFor, within } from '../../../testUtils';

const CATCH_UP_MS = 12_000;

/** `fetch` answering with these balances in turn, repeating the last; `'fail'` is a failed read. */
const answerBalances = (...answers: Array<{ eth: string; weth: string } | 'fail'>) => {
  const fetchMock = vi.fn(async () => {
    const answer = answers.length > 1 ? answers.shift()! : answers[0];
    return {
      ok: answer !== 'fail',
      status: answer === 'fail' ? 502 : 200,
      json: async () => answer,
    };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};

const ONE_ETH = { eth: '1000000000000000000', weth: '0' };
const AFTER_WRAP = { eth: '999900000000000000', weth: '100000000000000' };

const renderDemo = async () => {
  const wallet = fakeWallet({ permitted: true });
  await act(async () => {
    render(<WethDemo address={ALICE} provider={wallet.provider} />);
  });
  return wallet;
};

const wrapButton = () => screen.getByRole('button', { name: 'Wrap 0.0001 ETH' });
const balanceOf = (symbol: string) =>
  screen.getByText(symbol, { selector: 'dt' }).nextElementSibling;
const faucetHint = () => screen.queryByText(/This account has no Sepolia ETH\./);

describe('WethDemo', () => {
  beforeAll(loadTheme);

  afterEach(() => {
    forgetTransactions();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('shows the ETH and WETH balances', async () => {
    answerBalances(AFTER_WRAP);

    await renderDemo();

    expect(balanceOf('ETH')).toHaveTextContent('0.9999');
    expect(balanceOf('WETH')).toHaveTextContent('0.0001');
    expect(faucetHint()).not.toBeInTheDocument();
  });

  it('says it is reading until the first answer', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );

    render(<WethDemo address={ALICE} provider={null} />);

    expect(balanceOf('ETH')).toHaveTextContent('Reading the balance');
    expect(balanceOf('WETH')).toHaveTextContent('Reading the balance');
  });

  it('points an account without ETH to a faucet', async () => {
    answerBalances({ eth: '0', weth: '0' });

    await renderDemo();

    expect(faucetHint()).toBeInTheDocument();
  });

  it('announces that the balances could not be read, and keeps focus there on the next try', async () => {
    answerBalances('fail', ONE_ETH);
    await renderDemo();
    expect(
      screen.getByText('Could not read the balances.', { selector: '[aria-live]' }),
    ).toBeInTheDocument();
    expect(screen.queryByText('WETH', { selector: 'dt' })).not.toBeInTheDocument();
    const retry = screen.getByRole('button', { name: 'Try again' });
    retry.focus();

    fireEvent.click(retry);
    expect(screen.getByRole('group', { name: 'Balances' })).toHaveFocus();
    expect(balanceOf('ETH')).toHaveTextContent('Reading the balance');
    expect(screen.queryByText('Could not read the balances.')).not.toBeInTheDocument();

    await waitFor(() => expect(balanceOf('ETH')).toHaveTextContent('1'));
  });

  it('sums up what will be sent', async () => {
    answerBalances(ONE_ETH);

    await renderDemo();

    const summary = screen.getByRole('heading', {
      level: 3,
      name: 'What you will send',
    }).parentElement!;
    for (const text of ['Sepolia', 'deposit', '0.0001 ETH']) {
      expect(within(summary).getByText(text)).toBeInTheDocument();
    }
    const contract = within(summary).getByRole('link', { name: WETH_ADDRESS });
    expect(contract).toHaveAttribute(
      'href',
      `https://sepolia.etherscan.io/address/${WETH_ADDRESS}`,
    );
    expect(contract).toHaveAttribute('title', WETH_ADDRESS);
    expect(contract).toHaveAttribute('target', '_blank');
  });

  it('hands the deposit to the wallet, and is busy while it waits for the person', async () => {
    answerBalances(ONE_ETH);
    const wallet = await renderDemo();
    wallet.sendTransaction.mockImplementationOnce(() => new Promise<string>(() => {}));

    await act(async () => {
      fireEvent.click(wrapButton());
    });

    expect(wallet.request).toHaveBeenCalledWith({
      method: 'eth_sendTransaction',
      params: [
        {
          from: ALICE,
          to: WETH_ADDRESS,
          data: '0xd0e30db0',
          value: '0x5af3107a4000',
          chainId: SEPOLIA_HEX,
        },
      ],
    });
    expect(screen.getByText('Confirm the transaction in your wallet.')).toBeInTheDocument();
    expect(wrapButton()).toHaveAttribute('aria-disabled', 'true');
    expect(wrapButton()).toHaveAttribute('aria-busy', 'true');
  });

  it('reads the balances again on confirmation, and once more a block later', async () => {
    const fetchMock = answerBalances(ONE_ETH, ONE_ETH, AFTER_WRAP);
    await renderDemo();
    vi.useFakeTimers();

    await act(async () => {
      fireEvent.click(wrapButton());
    });

    expect(screen.getByText('Confirmed.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View transaction' })).toHaveAttribute(
      'href',
      `https://sepolia.etherscan.io/tx/${HASH}`,
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);

    await act(() => vi.advanceTimersByTimeAsync(CATCH_UP_MS - 1));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(() => vi.advanceTimersByTimeAsync(1));

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(balanceOf('WETH')).toHaveTextContent('0.0001');
    expect(wrapButton()).not.toHaveAttribute('aria-disabled');
  });

  it('makes the late read also when another transaction is declined meanwhile', async () => {
    const fetchMock = answerBalances(ONE_ETH, ONE_ETH, AFTER_WRAP);
    const wallet = await renderDemo();
    vi.useFakeTimers();
    const press = () => act(async () => void fireEvent.click(wrapButton()));
    await press();
    wallet.sendTransaction.mockRejectedValueOnce({ code: 4001 });
    await press();
    expect(screen.getByText('You declined the transaction.')).toBeInTheDocument();

    await act(() => vi.advanceTimersByTimeAsync(CATCH_UP_MS));

    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(balanceOf('WETH')).toHaveTextContent('0.0001');
  });
});
