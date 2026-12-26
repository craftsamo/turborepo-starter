import { KNOWN_WALLETS } from '@/components/Wallet/knownWallets';
import { NoWallet } from '@/components/Wallet/NoWallet';
import { WalletProvider } from '@/components/Wallet/WalletProvider';
import { render, screen, userEvent } from '../../testUtils';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15';
const DESKTOP = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36';

const wallets = Object.values(KNOWN_WALLETS);

const useUserAgent = (userAgent: string) =>
  vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(userAgent);

const mount = (linkQueryParams?: readonly string[]) =>
  render(
    <WalletProvider linkQueryParams={linkQueryParams}>
      <NoWallet />
    </WalletProvider>,
  );

const pageUrl = (query = '') => `${window.location.origin}/page${query}`;

const copyButton = () => screen.queryByRole('button', { name: "Copy this page's URL" });

describe('NoWallet', () => {
  let userAgent: ReturnType<typeof useUserAgent>;

  beforeEach(() => {
    window.history.replaceState(null, '', '/page?ref=abc&token=secret#part');
  });

  afterEach(() => {
    userAgent.mockRestore();
    window.history.replaceState(null, '', '/');
  });

  describe('on a phone', () => {
    beforeEach(() => {
      userAgent = useUserAgent(IPHONE);
    });

    it('links to each known wallet app for the current page, in the same tab', async () => {
      mount();

      expect(await screen.findAllByRole('link')).toHaveLength(wallets.length);
      for (const wallet of wallets) {
        const link = screen.getByRole('link', { name: `Open in ${wallet.name}` });
        expect(link).toHaveAttribute('href', wallet.openInApp(pageUrl()));
        expect(link).not.toHaveAttribute('target');
      }
    });

    it('keeps only the named query parameters, in the links and the copied URL', async () => {
      const user = userEvent.setup();
      const writeText = vi.spyOn(navigator.clipboard, 'writeText');
      mount(['ref']);

      for (const wallet of wallets) {
        expect(await screen.findByRole('link', { name: `Open in ${wallet.name}` })).toHaveAttribute(
          'href',
          wallet.openInApp(pageUrl('?ref=abc')),
        );
      }
      await user.click(copyButton()!);

      expect(writeText).toHaveBeenCalledWith(pageUrl('?ref=abc'));
      expect(screen.getByRole('button', { name: 'URL copied' })).toBeInTheDocument();
      expect(screen.getByText('URL copied', { selector: '[aria-live]' })).toBeInTheDocument();
    });

    it('shows and announces the URL to copy by hand when the clipboard rejects', async () => {
      const user = userEvent.setup();
      vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
      mount();

      await user.click(await screen.findByRole('button', { name: "Copy this page's URL" }));

      expect(screen.getByText(pageUrl(), { selector: '[aria-live]' })).not.toHaveClass('sr-only');
      expect(screen.queryByText('URL copied')).not.toBeInTheDocument();
    });
  });

  describe('on a desktop', () => {
    beforeEach(() => {
      userAgent = useUserAgent(DESKTOP);
    });

    it('links to the download pages in a new tab, with nothing to copy', async () => {
      mount();

      expect(await screen.findAllByRole('link')).toHaveLength(wallets.length);
      for (const wallet of wallets) {
        const link = screen.getByRole('link', { name: `Get ${wallet.name}` });
        expect(link).toHaveAttribute('href', wallet.download);
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
      expect(copyButton()).not.toBeInTheDocument();
    });
  });
});
