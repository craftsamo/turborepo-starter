import '@testing-library/dom';
import { act, render, screen } from '../../testUtils';
import { WalletSection } from '../../../app/(app)/showcase/_components';

describe('WalletSection', () => {
  it('leads to the wallet demo and names its steps in order', async () => {
    await act(async () => {
      render(<WalletSection />);
    });

    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('From wallet to chain.');
    expect(screen.getByRole('link', { name: 'Open wallet demo' })).toHaveAttribute(
      'href',
      '/showcase/wallet',
    );
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      expect.stringContaining('Find'),
      expect.stringContaining('Connect'),
      expect.stringContaining('Read'),
      expect.stringContaining('Send'),
    ]);
  });
});
