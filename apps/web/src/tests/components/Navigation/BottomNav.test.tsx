import { createPortal } from 'react-dom';
import { renderToString } from 'react-dom/server';
import { ThemeProvider } from 'next-themes';
import '@testing-library/dom';
import { act, render, screen, userEvent, within } from '../../testUtils';
import {
  BottomNav,
  navItems,
  type BottomNavProps,
  type NavItem,
  type NavTool,
} from '../../../components/Navigation';

let pathname = '/showcase/streaming';
const push = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push }),
}));

/** What a project makes of the tools main has. */
let change = (tools: NavTool[]) => tools;
vi.mock('../../../components/Navigation/useNavTools', async (importActual) => {
  const actual = await importActual<typeof import('../../../components/Navigation/useNavTools')>();
  return { useNavTools: () => change(actual.useNavTools()) };
});

const getBar = () => document.querySelector<HTMLElement>('[data-slot="bottom-bar"]');
const getTabs = () => screen.getByRole('navigation', { name: 'Primary' });
const getMenu = () => screen.getByRole('navigation', { name: 'Menu' });
const getMenuButton = () => screen.getByRole('button', { name: 'Menu' });

const names = (element: HTMLElement) =>
  within(element)
    .getAllByRole('link')
    .map((link) => link.textContent);

const Bar = (props: Partial<BottomNavProps>) => (
  <>
    <BottomNav items={navItems} {...props} />
    <button type='button'>On the page</button>
  </>
);

const renderBar = async (props?: Partial<BottomNavProps>) => {
  // A link prefetches when the pointer reaches it.
  const { rerender, unmount } = render(<Bar {...props} />, {
    router: { prefetch: async () => {} },
  });
  await act(async () => {});
  return { rerender: () => rerender(<Bar {...props} />), unmount, user: userEvent.setup() };
};

/** Runs `run` with a scrollable `main[data-mode]` on the page, removing it afterwards. */
const withScreen = async (
  run: (scrollTo: (top: number) => void) => Promise<void>,
): Promise<void> => {
  const main = document.createElement('main');
  main.dataset.mode = 'flow';
  Object.defineProperty(main, 'clientHeight', { value: 800 });
  Object.defineProperty(main, 'scrollHeight', { value: 3000 });
  document.body.append(main);

  const scrollTo = (top: number) => {
    act(() => {
      main.scrollTop = top;
      main.dispatchEvent(new Event('scroll'));
    });
  };

  try {
    await run(scrollTo);
  } finally {
    main.remove();
  }
};

beforeEach(() => {
  pathname = '/showcase/streaming';
  change = (tools) => tools;
  push.mockClear();
  // The theme a test has chosen.
  localStorage.clear();
});

describe('BottomNav hide on scroll', () => {
  it('slides the floating bar away on scroll down and back on scroll up', async () => {
    await withScreen(async (scrollTo) => {
      await renderBar({ variant: 'floating' });

      expect(getBar()).not.toHaveAttribute('data-hidden');
      scrollTo(400);
      expect(getBar()).toHaveAttribute('data-hidden', 'true');
      scrollTo(380);
      expect(getBar()).not.toHaveAttribute('data-hidden');
      scrollTo(1000);
      expect(getBar()).toHaveAttribute('data-hidden', 'true');
      scrollTo(2200);
      expect(getBar()).not.toHaveAttribute('data-hidden');
    });
  });

  it('shows the hidden bar again when focus enters it', async () => {
    await withScreen(async (scrollTo) => {
      await renderBar({ variant: 'floating' });

      scrollTo(1000);
      expect(getBar()).toHaveAttribute('data-hidden', 'true');
      act(() => within(getTabs()).getByRole('link', { name: 'Showcase' }).focus());
      expect(getBar()).not.toHaveAttribute('data-hidden');
    });
  });

  it.each<[string, Partial<BottomNavProps>]>([
    ['when docked', { variant: 'docked' }],
    ['when told not to', { variant: 'floating', hideOnScroll: false }],
  ])('never hides the bar %s', async (_, props) => {
    await withScreen(async (scrollTo) => {
      await renderBar(props);

      scrollTo(1000);
      expect(getBar()).not.toHaveAttribute('data-hidden');
    });
  });

  it('leaves the tools in the corner alone unless asked to hide them', async () => {
    await withScreen(async (scrollTo) => {
      const { unmount } = await renderBar({ variant: 'floating', toolsHideOnScroll: true });
      scrollTo(1000);
      expect(getBar()).toHaveAttribute('data-tools-hidden', 'true');

      unmount();
      await renderBar({ variant: 'floating' });
      scrollTo(400);
      scrollTo(1000);
      expect(getBar()).not.toHaveAttribute('data-tools-hidden');
    });
  });

  it('stays while the menu is open', async () => {
    await withScreen(async (scrollTo) => {
      const { user } = await renderBar({ variant: 'floating' });
      await user.click(getMenuButton());

      scrollTo(1000);

      expect(getBar()).not.toHaveAttribute('data-hidden');
    });
  });
});

describe('BottomNav tabs', () => {
  it('has a tab for the primary items, and marks the parent of a page without one', async () => {
    await renderBar();

    expect(names(getTabs())).toEqual(['Home', 'Showcase', 'GitHub']);
    expect(within(getTabs()).getByRole('link', { current: 'page' })).toHaveTextContent('Showcase');
  });

  it.each(['docked', 'floating'] as const)(
    'keeps only destination links inside the navigation landmarks (%s)',
    async (variant) => {
      await renderBar({ variant });

      for (const nav of screen.getAllByRole('navigation')) {
        expect(within(nav).queryByRole('button')).toBeNull();
      }
      expect(
        screen.getByRole('button', { name: 'Light theme, switch to dark' }),
      ).toBeInTheDocument();
    },
  );

  it.each<[string, Partial<BottomNavProps>]>([
    ['labels', { labels: 'hidden' }],
    ['icons', { icons: 'hidden' }],
  ])('keeps its names without %s', async (_, props) => {
    await renderBar({ variant: 'floating', ...props });

    for (const name of ['Home', 'Showcase', 'GitHub']) {
      expect(within(getTabs()).getByRole('link', { name })).toBeInTheDocument();
    }
    // Whether the bar is low then is a question for the layout spec.
    expect(getBar()).toHaveAttribute('data-compact');
  });

  it('leads to the page through the router', async () => {
    const { user } = await renderBar();

    await user.click(within(getTabs()).getByRole('link', { name: 'Home' }));

    expect(push).toHaveBeenCalledExactlyOnceWith('/');
  });
});

describe('BottomNav menu', () => {
  it('has every item and marks the one of the page itself', async () => {
    await renderBar({ menuHeader: 'Demo user' });

    expect(names(getMenu())).toEqual(navItems.map(({ label }) => label));
    expect(within(getMenu()).getByRole('link', { current: 'page' })).toHaveTextContent('Streaming');
    expect(within(getMenu()).getByRole('link', { name: 'GitHub' })).toHaveAttribute(
      'target',
      '_blank',
    );
    expect(screen.getByText('Demo user')).toBeInTheDocument();
  });

  it('has the items under the headings of their groups, which the bar leaves out', async () => {
    const items: NavItem[] = [
      { group: 'Sales', label: 'Overview', href: '/dashboard', icon: null },
      { group: 'Sales', label: 'Orders', href: '/dashboard/orders', icon: null, badge: ' 24' },
      { group: 'Store', label: 'Settings', href: '/dashboard/settings', icon: null },
    ];
    await renderBar({ items, menuHeader: 'Demo user' });

    const list = (name: string) => within(getMenu()).getByRole('list', { name });
    expect(names(list('Sales'))).toEqual(['Overview', 'Orders 24']);
    expect(names(list('Store'))).toEqual(['Settings']);
    expect(names(getTabs())).toEqual(['Overview', 'Orders 24', 'Settings']);
    expect(within(getTabs()).queryByText('Sales')).toBeNull();
  });

  it('has a button only when it holds more than the tabs', async () => {
    const fits: NavItem[] = navItems.filter(({ primary }) => primary);
    const { unmount } = await renderBar({ items: fits });
    expect(screen.queryByRole('button', { name: 'Menu' })).toBeNull();

    unmount();
    await renderBar({ items: fits, menuHeader: 'Demo user' });
    expect(getMenuButton()).toBeInTheDocument();
  });

  it('leaves no line for buttons when there is neither a tool nor a menu', async () => {
    change = () => [];
    await renderBar({ items: navItems.slice(0, 1) });

    expect(within(getBar()!).queryByRole('button')).toBeNull();
    // How much room the page leaves for the bar then is told by this.
    expect(getBar()).toHaveAttribute('data-bare');
  });

  it('takes the place of the tabs and the tools while it is open', async () => {
    const { user } = await renderBar();
    const theme = screen.getByRole('button', { name: 'Light theme, switch to dark' });
    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(getMenu().closest('[inert]')).not.toBeNull();

    await user.click(getMenuButton());

    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'true');
    expect(getMenu().closest('[inert]')).toBeNull();
    expect(getTabs()).toHaveAttribute('inert');
    expect(theme.closest('[inert]')).not.toBeNull();
  });

  it('closes on Escape and gives the focus back to its button', async () => {
    const { user } = await renderBar();
    await user.click(getMenuButton());
    act(() => within(getMenu()).getByRole('link', { name: 'Streaming' }).focus());

    await user.keyboard('{Escape}');

    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(getMenuButton()).toHaveFocus();
  });

  it('closes when an item is chosen, and leads there', async () => {
    const { user } = await renderBar();
    await user.click(getMenuButton());

    // Whether it already takes presses is a matter of its transition, which jsdom does not run.
    act(() => within(getMenu()).getByRole('link', { name: 'Home' }).click());

    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(push).toHaveBeenCalledExactlyOnceWith('/');
  });

  it('closes when the page changes without a press in it', async () => {
    const { rerender, user } = await renderBar();
    await user.click(getMenuButton());

    pathname = '/';
    rerender();

    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on a press outside and when the focus moves on to the page', async () => {
    const { user } = await renderBar();
    const outside = screen.getByRole('button', { name: 'On the page' });
    await user.click(getMenuButton());
    await user.click(document.querySelector('[data-slot="nav-scrim"]')!);
    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');

    await user.click(getMenuButton());
    act(() => outside.focus());
    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'false');
    expect(outside).toHaveFocus();
  });
});

describe('BottomNav menu header', () => {
  it('may open something elsewhere in the document, which takes its own Escape', async () => {
    const list = (
      <button type='button' onKeyDown={(event) => event.preventDefault()}>
        In a portal
      </button>
    );
    const { user } = await renderBar({ menuHeader: createPortal(list, document.body) });
    await user.click(getMenuButton());

    await user.click(screen.getByRole('button', { name: 'In a portal' }));
    await user.keyboard('{Escape}');

    expect(getMenuButton()).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('BottomNav tools', () => {
  const language = (onPress = vi.fn()): NavTool => ({
    id: 'language',
    label: 'Switch to Japanese',
    icon: <svg data-testid='language-icon' />,
    text: '日本語',
    onPress,
  });

  it('has a single tool itself', async () => {
    await renderBar();

    expect(screen.getByRole('button', { name: 'Light theme, switch to dark' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Preferences' })).toBeNull();
  });

  it('stows several behind one button, and leaves them open after a press', async () => {
    const onPress = vi.fn();
    change = (tools) => [language(onPress), ...tools];
    const { user } = await renderBar();
    const button = screen.getByRole('button', { name: 'Preferences' });
    const tool = screen.getByRole('button', { name: 'Switch to Japanese' });
    expect(tool.closest('[inert]')).not.toBeNull();

    await user.click(button);
    expect(tool.closest('[inert]')).toBeNull();
    await user.click(tool);

    expect(onPress).toHaveBeenCalledOnce();
    expect(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('names the theme that is on, and keeps the focus as the name changes', async () => {
    // Of several, each is found by its key.
    change = (tools) => [language(), ...tools];
    const { user } = await renderBar();
    await user.click(screen.getByRole('button', { name: 'Preferences' }));
    const theme = screen.getByRole('button', { name: 'Light theme, switch to dark' });

    await user.click(theme);

    expect(theme).toHaveAccessibleName('Dark theme, switch to light');
    expect(theme).toHaveFocus();
  });

  it('names no theme before hydration, even where it could be known', () => {
    // The markup has to equal that of the server, which cannot know it.
    const html = renderToString(
      <ThemeProvider defaultTheme='dark'>
        <BottomNav items={navItems} />
      </ThemeProvider>,
    );

    expect(html).toContain('aria-label="Toggle color theme"');
  });

  it.each(['a press on the page', 'the menu', 'Escape'])('puts them away on %s', async (what) => {
    change = (tools) => [language(), ...tools];
    const { user } = await renderBar();
    const button = screen.getByRole('button', { name: 'Preferences' });
    await user.click(button);

    if (what === 'Escape') await user.keyboard('{Escape}');
    else if (what === 'the menu') await user.click(getMenuButton());
    else await user.click(screen.getByRole('button', { name: 'On the page' }));

    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it.each<[string, Partial<BottomNavProps>, boolean, boolean]>([
    ['its icon', {}, true, false],
    ['its icon and text', { toolLabels: 'visible' }, true, true],
    ['its text', { icons: 'hidden' }, false, true],
  ])('shows %s, under the same name', async (_, props, icon, text) => {
    change = (tools) => [language(), ...tools];
    await renderBar(props);

    const tool = screen.getByRole('button', { name: 'Switch to Japanese' });
    expect(within(tool).queryByTestId('language-icon') !== null).toBe(icon);
    expect(within(tool).queryByText('日本語') !== null).toBe(text);
  });

  it('says when a single one is wider than an icon', async () => {
    const getTools = () => document.querySelector('[data-slot="nav-tools"]');
    const { unmount } = await renderBar();
    expect(getTools()).not.toHaveAttribute('data-wide');

    unmount();
    await renderBar({ toolLabels: 'visible' });
    // How much room the page leaves for the corner then is told by this.
    expect(getTools()).toHaveAttribute('data-wide');
  });
});
