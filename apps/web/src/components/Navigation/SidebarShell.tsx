'use client';

import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { SidebarProvider } from '@workspace/ui/components/sidebar';
import { BottomNav } from './BottomNav';
import { NavSidebar } from './NavSidebar';
import { recallSidebar } from './sidebarCookie';
import { Toolbar } from './Toolbar';
import type { NavigationProps } from './types';

interface SidebarShellProps extends NavigationProps {
  /** Who is signed in, in the sidebar and in the menu of a phone. */
  account: ReactNode;
  /** The part of it that the end of the top bar has room for, such as a picture. */
  avatar: ReactNode;
  /** Whether the sidebar starts wide and not compact; see `isSidebarOpen`. */
  defaultOpen?: boolean;
  /** The page, rooted in a `Screen`. */
  children: ReactNode;
}

/**
 * How wide the sidebar is: enough for the name of the app beside its button; and when it is
 * compact, without its own padding, as a row and the padding of its group.
 */
const widths = { '--sidebar-width': '16.5rem', '--sidebar-width-icon': '3.5rem' } as CSSProperties;

/** From `lg` up the sidebar takes the place of the bars. */
const WIDE = '(width >= 64rem)';

const isField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('input, textarea, select'));

/**
 * App shell for more destinations than a bar can show. A phone has the `BottomNav`,
 * without a top bar, and a tablet held upright the `Toolbar`. From `lg` up all items
 * are in a sidebar instead, which can be made compact. What the bars take, such as
 * `variant`, is passed on to them.
 *
 * Like the `(app)` layout it is a fixed-height frame that never scrolls.
 */
export const SidebarShell = ({
  account,
  avatar,
  defaultOpen = true,
  children,
  ...bars
}: SidebarShellProps) => {
  const [open, setOpen] = useState(defaultOpen);

  // Going back can bring up a layout the router kept, from before the choice was made.
  useLayoutEffect(() => setOpen((now) => recallSidebar() ?? now), []);

  // The sidebar gets compact by Ctrl+B or ⌘B, too. Without one on the screen those keys are the
  // browser's, and in a field they move the caret.
  useEffect(() => {
    const keepFromSidebar = (event: KeyboardEvent) => {
      if (event.key !== 'b' || !(event.ctrlKey || event.metaKey)) return;
      if (isField(event.target) || !window.matchMedia(WIDE).matches) event.stopPropagation();
    };
    window.addEventListener('keydown', keepFromSidebar, true);
    return () => window.removeEventListener('keydown', keepFromSidebar, true);
  }, []);

  return (
    <SidebarProvider
      open={open}
      onOpenChange={setOpen}
      style={widths}
      className='h-svh min-h-0 overflow-hidden motion-reduce:**:data-[slot^=sidebar]:transition-none!'
    >
      <NavSidebar items={bars.items} account={account} />
      <div className='flex min-w-0 flex-1 flex-col max-sm:pt-[env(safe-area-inset-top)]'>
        <div className='max-sm:hidden lg:hidden'>
          <Toolbar {...bars} end={avatar} />
        </div>
        {children}
        <div className='lg:hidden'>
          <BottomNav {...bars} menuHeader={account} />
        </div>
      </div>
    </SidebarProvider>
  );
};
