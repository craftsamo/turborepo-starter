import '@testing-library/dom';
import type { Language } from '@workspace/constants';
import { act, render, screen, userEvent } from '../../testUtils';
import { BottomNav, Toolbar } from '../../../components/Navigation';

vi.unmock('@/i18n/navigation');
vi.mock('next/navigation', async (importActual) => ({
  ...(await importActual<typeof import('next/navigation')>()),
  usePathname: () => '/en/showcase',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

describe('useNavTools', () => {
  const originalLocation = window.location;
  const replace = vi.fn();

  beforeEach(() => {
    replace.mockClear();
    // The theme a test has chosen.
    localStorage.clear();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { search: '', hash: '', replace },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
  });

  const renderTools = async (locale?: Language) => {
    render(<BottomNav items={[]} toolLabels='visible' />, { locale });
    await act(async () => {});
    return userEvent.setup();
  };

  it('names the other language in that language', async () => {
    await renderTools();

    expect(screen.getByRole('button', { name: 'Switch to 日本語' })).toBeInTheDocument();
    expect(screen.getByText('日本語')).toHaveAttribute('lang', 'ja');
  });

  it('switches the language once, and is busy from then on', async () => {
    const user = await renderTools();
    await user.click(screen.getByRole('button', { name: 'Preferences' }));
    const button = screen.getByRole('button', { name: 'Switch to 日本語' });
    expect(button).not.toHaveAttribute('aria-busy');
    expect(button).not.toHaveAttribute('aria-disabled');

    await user.click(button);
    await user.click(button);

    expect(replace).toHaveBeenCalledExactlyOnceWith('/ja/showcase');
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveFocus();
  });

  it('offers English on a Japanese page', async () => {
    await renderTools('ja');

    expect(screen.getByRole('button', { name: 'Englishに切り替える' })).toBeInTheDocument();
    expect(screen.getByText('English')).toHaveAttribute('lang', 'en');
  });

  it('names the theme that is on in Japanese', async () => {
    const user = await renderTools('ja');
    await user.click(screen.getByRole('button', { name: '設定' }));
    const theme = screen.getByRole('button', { name: 'ライトテーマ、ダークに切り替える' });

    await user.click(theme);

    expect(theme).toHaveAccessibleName('ダークテーマ、ライトに切り替える');
  });
});

describe('Navigation in Japanese', () => {
  it('has Japanese names on both bars', async () => {
    render(
      <>
        <Toolbar items={[]} />
        <BottomNav items={[]} menuHeader='Demo user' />
      </>,
      { locale: 'ja' as Language },
    );
    await act(async () => {});

    expect(screen.getAllByRole('navigation', { name: 'メイン' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'メニュー' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'メニュー' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '設定' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Turborepo Starter のロゴ' })).toBeInTheDocument();
  });
});
