import '@testing-library/dom';
import { act, render, screen, userEvent, within } from '../../testUtils';
import {
  getNavItems,
  Toolbar,
  type NavItem,
  type ToolbarProps,
} from '../../../components/Navigation';

const push = vi.fn();
vi.unmock('@/i18n/navigation');
vi.mock('next/navigation', async (importActual) => ({
  ...(await importActual<typeof import('next/navigation')>()),
  usePathname: () => '/en/showcase/streaming',
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));

const navItems = await getNavItems();

const many: NavItem[] = [
  ...navItems,
  ...['Products', 'Pricing', 'Blog'].map((label) => ({ label, href: `/${label}`, icon: null })),
];

const renderToolbar = async (props?: Partial<ToolbarProps>) => {
  // A link prefetches when the pointer reaches it.
  render(<Toolbar items={navItems} {...props} />, { router: { prefetch: async () => {} } });
  await act(async () => {});
  return { nav: screen.getByRole('navigation', { name: 'Primary' }), user: userEvent.setup() };
};

const names = (nav: HTMLElement) =>
  within(within(nav).getByRole('list'))
    .getAllByRole('listitem')
    .map((tab) => tab.textContent);

beforeEach(() => push.mockClear());

describe('Toolbar', () => {
  it('has a tab for every item but home, where the logo leads', async () => {
    const { nav } = await renderToolbar();

    expect(names(nav)).toEqual(['Showcase', 'Streaming', 'GitHub']);
    expect(screen.getByRole('link', { name: /Turborepo Starter/ })).toHaveAttribute('href', '/en');
  });

  it('marks the tab of the page itself and not its parent', async () => {
    const { nav } = await renderToolbar();

    const current = within(nav).getAllByRole('link', { current: 'page' });
    expect(current.map((tab) => tab.textContent)).toEqual(['Streaming']);
  });

  it.each([2, 3, Infinity])('keeps all tabs in one list when %s show in full', async (count) => {
    const { nav } = await renderToolbar({ items: many, visibleTabs: count });

    expect(names(nav)).toEqual(many.slice(1).map(({ label }) => label));
  });

  it.each<[string, Partial<ToolbarProps>]>([
    ['labels', { labels: 'hidden' }],
    ['icons', { icons: 'hidden' }],
  ])('keeps the names of its tabs without %s', async (_, props) => {
    const { nav } = await renderToolbar(props);

    expect(within(nav).getByRole('link', { name: 'Streaming' })).toBeInTheDocument();
  });

  it('keeps the focus off its arrows, which screen readers do not know', async () => {
    const { user } = await renderToolbar();

    await user.click(document.querySelector('button[aria-hidden]')!);

    expect(document.body).toHaveFocus();
  });

  it('leads to a page through the router, and to another site without it', async () => {
    const { nav, user } = await renderToolbar({ end: 'Demo user' });

    await user.click(within(nav).getByRole('link', { name: 'Showcase' }));

    expect(push).toHaveBeenCalledExactlyOnceWith('/en/showcase');
    expect(within(nav).getByRole('link', { name: 'GitHub' })).toHaveAttribute('target', '_blank');
    expect(screen.getByText('Demo user')).toBeInTheDocument();
  });
});
