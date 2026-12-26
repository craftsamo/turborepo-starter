import '@testing-library/dom';
import { act, render, screen } from '../../../testUtils';
import WalletLayout from '../../../../app/(app)/(wallet)/layout';
import WalletPage from '../../../../app/(app)/(wallet)/showcase/wallet/page';

describe('WalletPage', () => {
  it('renders the wallet card inside the wallet layout', async () => {
    await act(async () => {
      render(await WalletLayout({ children: await WalletPage(), params: Promise.resolve([]) }));
    });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Bring your own wallet.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Your wallet' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to showcase' })).toHaveAttribute(
      'href',
      '/showcase',
    );
    expect(screen.getByRole('button', { name: 'Connect wallet' })).toBeInTheDocument();
  });
});
