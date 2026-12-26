import type { Chain } from 'viem';
import { foundry, sepolia } from 'viem/chains';
import { TransactionNotice, type TransactionStatus } from '@/components/Wallet/transaction';
import { HASH } from '../../../helpers/fixtures';
import { loadTheme } from '../../../helpers/loadTheme';
import { render, screen } from '../../../testUtils';

const renderNotice = (status: TransactionStatus, chain: Chain = sepolia) =>
  render(<TransactionNotice status={status} chain={chain} />);

const liveRegion = (container: HTMLElement) => container.querySelector('[aria-live="polite"]');
const link = () => screen.queryByRole('link', { name: 'View transaction' });

describe('TransactionNotice', () => {
  beforeAll(loadTheme);

  it('keeps an empty live region while idle', () => {
    const { container } = renderNotice({ kind: 'idle' });

    expect(liveRegion(container)).toBeInTheDocument();
    expect(liveRegion(container)).toBeEmptyDOMElement();
  });

  it('says the transaction is pending and links to it', () => {
    renderNotice({ kind: 'pending', hash: HASH });

    expect(screen.getByText('Sent. Waiting for it to confirm.')).toBeInTheDocument();
    expect(link()).toHaveAttribute('href', `https://sepolia.etherscan.io/tx/${HASH}`);
    expect(link()).toHaveAttribute('target', '_blank');
    expect(link()).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('names the network to switch back to, and keeps the link', () => {
    renderNotice({ kind: 'offChain', hash: HASH });

    expect(
      screen.getByText('Sent. Switch your wallet back to Sepolia to see it confirm.'),
    ).toBeInTheDocument();
    expect(link()).toHaveAttribute('href', `https://sepolia.etherscan.io/tx/${HASH}`);
  });

  it('has no link on a chain without an explorer', () => {
    renderNotice({ kind: 'pending', hash: HASH }, foundry);

    expect(screen.getByText('Sent. Waiting for it to confirm.')).toBeInTheDocument();
    expect(link()).not.toBeInTheDocument();
  });

  it('says why a transaction failed, naming the network', () => {
    const { container } = renderNotice({ kind: 'chainRejected' });

    expect(liveRegion(container)).toHaveTextContent(
      'The wallet stayed on another network. This needs Sepolia.',
    );
    expect(link()).not.toBeInTheDocument();
  });
});
