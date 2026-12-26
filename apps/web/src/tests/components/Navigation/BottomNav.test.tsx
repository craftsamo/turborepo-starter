import '@testing-library/dom';
import { act, render, screen, userEvent, within } from '../../testUtils';
import { ToolbarLink } from '../../../components/Navigation/ToolbarLink';
import {
  BottomNav,
  navItems,
  type BottomNavProps,
  type NavTool,
} from '../../../components/Navigation';

let pathname = '/showcase/streaming';
vi.mock('next/navigation', () => ({
  usePathname: () => pathname,
}));

/** What a project makes of the tools main has. */
let change = (tools: NavTool[]) => tools;
vi.mock('../../../components/Navigation/useNavTools', async (importActual) => {
  const actual = await importActual<typeof import('../../../components/Navigation/useNavTools')>();
  return { useNavTools: () => change(actual.useNavTools()) };
});

const getBar = () => document.querySelector<HTMLElement>('[data-slot="bottom-bar"]');
const getTabs = () => screen.getByRole('navigation', { name: 'Primary' });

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

  it('never hides the docked bar', async () => {
    await withScreen(async (scrollTo) => {
      await renderBar({ variant: 'docked' });

      scrollTo(1000);
      expect(getBar()).not.toHaveAttribute('data-hidden');
    });
  });
});

describe('BottomNav tabs', () => {
  it('has a tab for every item, and marks the parent of a page without one', async () => {
    await renderBar();

    expect(names(getTabs())).toEqual(navItems.map(({ label }) => label));
    expect(within(getTabs()).getByRole('link', { current: 'page' })).toHaveTextContent('Showcase');
  });

  it.each(['docked', 'floating'] as const)(
    'keeps only destination links inside the navigation landmarks (%s)',
    async (variant) => {
      await renderBar({ variant });

      for (const nav of screen.getAllByRole('navigation')) {
        expect(within(nav).queryByRole('button')).toBeNull();
      }
      expect(screen.getByRole('button', { name: 'Toggle color theme' })).toBeInTheDocument();
    },
  );

  it.each(['docked', 'floating'] as const)(
    'keeps its names without labels (%s)',
    async (variant) => {
      await renderBar({ variant, labels: 'hidden' });

      for (const name of ['Home', 'Showcase', 'GitHub']) {
        expect(within(getTabs()).getByRole('link', { name })).toBeInTheDocument();
      }
      // Whether the bar is low then is a question for the layout spec.
      expect(getBar()).toHaveAttribute('data-labels', 'hidden');
    },
  );
});

describe('BottomNav tools', () => {
  const language = (onPress = vi.fn()): NavTool => ({
    label: 'Switch to Japanese',
    icon: <svg />,
    onPress,
  });

  it('has a single tool itself', async () => {
    await renderBar();

    expect(screen.getByRole('button', { name: 'Toggle color theme' })).toBeInTheDocument();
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

  it.each(['a press on the page', 'Escape'])('puts them away on %s', async (what) => {
    change = (tools) => [language(), ...tools];
    const { user } = await renderBar();
    const button = screen.getByRole('button', { name: 'Preferences' });
    await user.click(button);

    if (what === 'Escape') await user.keyboard('{Escape}');
    else await user.click(screen.getByRole('button', { name: 'On the page' }));

    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('leaves no line for them when there are none', async () => {
    change = () => [];
    await renderBar();

    expect(within(getBar()!).queryByRole('button')).toBeNull();
    // How much room the page leaves for the bar then is told by this.
    expect(getBar()).toHaveAttribute('data-bare');
  });
});

describe('ToolbarLink', () => {
  it('marks the parent item active on a nested route', async () => {
    await act(async () => {
      render(<ToolbarLink href='/showcase' label='Showcase' />);
    });

    expect(screen.getByRole('link', { name: 'Showcase' })).toHaveAttribute('aria-current', 'page');
  });
});
