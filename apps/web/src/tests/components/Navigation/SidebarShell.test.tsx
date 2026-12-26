import '@testing-library/dom';
import { act, render, screen, userEvent, within } from '../../testUtils';
import { isSidebarOpen, type NavItem } from '../../../components/Navigation';
import { SidebarShell } from '../../../components/Navigation/SidebarShell';

vi.mock('next/navigation', () => ({
  usePathname: () => '/dashboard/orders/new',
  useRouter: () => ({ push: vi.fn() }),
}));

const items: NavItem[] = [
  { group: 'Sales', label: 'Overview', href: '/dashboard', icon: null },
  { group: 'Sales', label: 'Orders', href: '/dashboard/orders', icon: null },
  { group: 'Store', label: 'Messages', href: '/dashboard/messages', icon: null, badge: '3 new' },
];

const findSidebar = () => document.querySelector<HTMLElement>('[data-slot="sidebar"]');

const renderShell = async (props: { defaultOpen?: boolean } = {}) => {
  render(
    <SidebarShell items={items} account='Demo user' avatar='D' {...props}>
      <main>
        <input aria-label='Name' />
      </main>
    </SidebarShell>,
    // A link prefetches when the pointer reaches it.
    { router: { prefetch: async () => {} } },
  );
  await act(async () => {});
  return userEvent.setup();
};

afterEach(() => {
  document.cookie = 'sidebar_state=; max-age=0; path=/';
  // The theme a test has chosen.
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('SidebarShell', () => {
  it('marks the item a page belongs to in the sidebar and in what takes its place', async () => {
    await renderShell();
    const sidebar = within(findSidebar()!);

    // The sidebar, the top bar, the tabs of a phone and its menu. Which one shows is up to the screen.
    const current = screen.getAllByRole('link', { current: 'page' });
    expect(current.map((link) => link.textContent)).toEqual(Array(4).fill('Orders'));
    expect(sidebar.getByRole('list', { name: 'Sales' })).toBeInTheDocument();
    expect(sidebar.getByRole('link', { name: /^Messages 3 new/ })).toBeInTheDocument();
    expect(
      sidebar.getByRole('button', { name: 'Light theme, switch to dark' }),
    ).toBeInTheDocument();
  });

  it('names the theme that is on, and keeps the focus as the name changes', async () => {
    const user = await renderShell();
    const theme = within(findSidebar()!).getByRole('button', {
      name: 'Light theme, switch to dark',
    });

    await user.click(theme);

    expect(theme).toHaveAccessibleName('Dark theme, switch to light');
    expect(theme).toHaveFocus();
  });

  it('has its logo, tools and account in a landmark, as the top bar has', async () => {
    await renderShell();

    const landmarks = screen.getAllByRole('banner');
    expect(landmarks.filter((banner) => banner.contains(findSidebar()))).toHaveLength(1);
  });

  it('gets compact and wide again, and remembers it', async () => {
    const user = await renderShell();
    const toggle = screen.getByRole('button', { name: 'Toggle Sidebar' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');

    await user.click(toggle);

    expect(findSidebar()).toHaveAttribute('data-state', 'collapsed');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(document.cookie).toContain('sidebar_state=false');

    await user.click(toggle);

    expect(findSidebar()).toHaveAttribute('data-state', 'expanded');
    expect(document.cookie).toContain('sidebar_state=true');
  });

  it('shows the name of an icon beside it when it is compact', async () => {
    const user = await renderShell();
    const orders = within(findSidebar()!).getByRole('link', { name: 'Orders' });

    await user.hover(orders);
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Toggle Sidebar' }));
    await user.hover(orders);

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Orders');
    // The link has that name already, so it is not described by it as well.
    expect(orders).not.toHaveAccessibleDescription();
  });

  it('answers to Ctrl+B, but not where it is not shown or in a field', async () => {
    const user = await renderShell();
    const toggle = screen.getByRole('button', { name: 'Toggle Sidebar' });
    const press = () => user.keyboard('{Control>}b{/Control}');

    // No media query matches here until one is made to.
    await press();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(width >= 64rem)' }));
    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    await press();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    await press();

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('starts the way it was left', async () => {
    await renderShell({ defaultOpen: isSidebarOpen('false') });

    expect(findSidebar()).toHaveAttribute('data-state', 'collapsed');
    expect(isSidebarOpen(undefined)).toBe(true);
  });

  it('follows a later choice over what the server saw', async () => {
    document.cookie = 'sidebar_state=false; path=/';
    await renderShell({ defaultOpen: true });

    expect(findSidebar()).toHaveAttribute('data-state', 'collapsed');
  });

  it('leaves a phone to the bars', async () => {
    vi.stubGlobal('innerWidth', 390);
    const user = await renderShell();

    // The shortcut of the sidebar would open it as a sheet there.
    await user.keyboard('{Control>}b{/Control}');

    expect(findSidebar()).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Menu' })).toBeInTheDocument();
  });
});
