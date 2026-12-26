'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cva } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';
import { BottomTools } from './BottomTools';
import { navigationSurfaceVariants } from './styles';
import type { BottomNavProps } from './types';
import { useDisclosure } from './useDisclosure';
import { useHideOnScroll } from './useHideOnScroll';
import { useNavTools } from './useNavTools';

const bottomBarVariants = cva(
  // From `sm` up only the tools are left of it, in the corner.
  'z-40 sm:fixed sm:right-4 sm:bottom-[calc(1rem+env(safe-area-inset-bottom))]',
  {
    variants: {
      variant: {
        docked:
          'max-sm:relative max-sm:flex max-sm:items-stretch max-sm:pb-[env(safe-area-inset-bottom)]',
        /** The box also holds the empty line beside its buttons, which takes no presses. */
        floating:
          'pointer-events-none transition-transform duration-200 ease-out motion-reduce:transition-none max-sm:fixed max-sm:inset-x-0 max-sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] max-sm:mx-auto max-sm:flex max-sm:w-[calc(100%-2rem)] max-sm:max-w-80 max-sm:flex-col-reverse max-sm:items-end max-sm:gap-2',
      },
    },
    defaultVariants: { variant: 'docked' },
  },
);

const tabVariants = cva(
  'flex w-full select-none flex-col items-center justify-center gap-1 text-xs transition-[color,background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:scale-[0.97] [&_svg]:size-5',
  {
    variants: {
      variant: {
        docked: '',
        floating: 'rounded-full',
      },
      labels: {
        visible: '',
        hidden: '',
      },
      active: {
        true: '',
        false: '',
      },
    },
    compoundVariants: [
      { variant: 'docked', className: 'h-12' },
      { variant: 'floating', labels: 'visible', className: 'h-14 gap-0.5' },
      { variant: 'floating', labels: 'hidden', className: 'h-11' },
      { variant: 'docked', active: true, className: 'text-foreground' },
      {
        variant: 'docked',
        active: false,
        className: 'text-muted-foreground hover:text-foreground',
      },
      {
        variant: 'floating',
        active: true,
        className: 'bg-foreground/[0.07] text-primary dark:bg-primary/25 dark:text-foreground',
      },
      {
        variant: 'floating',
        active: false,
        className: 'text-foreground/80 hover:text-foreground',
      },
    ],
    defaultVariants: {
      variant: 'docked',
      labels: 'visible',
      active: false,
    },
  },
);

/**
 * What the navigation has at the bottom of the screen. On a phone that is a bar
 * with a tab for every item, icons over labels like the iOS tab bar, and the
 * tools; from `sm` up, where the `Toolbar` has the items, it is the tools alone,
 * in the corner. The tools are not destinations, so they stay outside the
 * landmark (see `useNavTools`).
 *
 * Docked, the bar stays in the app-shell flow with everything in one row, and
 * never hides; floating, it overlays the page with the tools above it, and
 * slides away while the page scrolls down (see `useHideOnScroll`). Both honor the
 * safe-area inset. `labels` hides the tab text (kept as accessible names) for a
 * compact icon-only bar.
 */
export const BottomNav = ({
  items,
  variant = 'docked',
  surface = 'solid',
  labels = 'visible',
}: BottomNavProps) => {
  const pathname = usePathname();
  const tools = useNavTools();
  const toolbox = useDisclosure();
  const { hidden, show } = useHideOnScroll(pathname);
  const docked = variant === 'docked';

  return (
    <div
      data-slot='bottom-bar'
      data-variant={variant}
      data-labels={labels}
      data-bare={tools.length === 0 || undefined}
      data-hidden={(!docked && hidden && !toolbox.open) || undefined}
      onFocus={show}
      className={cn(
        bottomBarVariants({ variant }),
        'max-sm:data-hidden:not-focus-within:translate-y-[calc(100%+1rem+env(safe-area-inset-bottom))]',
      )}
    >
      {docked && (
        <span
          aria-hidden='true'
          className={cn(
            navigationSurfaceVariants({ variant, surface }),
            'absolute inset-0 border-t sm:hidden',
          )}
        />
      )}
      <nav
        aria-label='Primary'
        className={cn(
          'relative sm:hidden',
          docked
            ? 'flex-1'
            : [
                navigationSurfaceVariants({ variant, surface }),
                'pointer-events-auto w-full rounded-full p-1',
              ],
        )}
      >
        <ul className='flex items-stretch'>
          {items.map((item) => {
            const active =
              !item.external &&
              (pathname === item.href ||
                (item.href !== '/' && pathname.startsWith(`${item.href}/`)));
            return (
              <li key={item.href} className='flex-1'>
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={tabVariants({ variant, labels, active })}
                >
                  {item.icon}
                  <span className={labels === 'hidden' ? 'sr-only' : undefined}>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {tools.length > 0 && (
        <div className={cn('relative', docked && 'flex items-center max-sm:pr-1')}>
          <BottomTools tools={tools} toolbox={toolbox} surface={surface} docked={docked} />
        </div>
      )}
    </div>
  );
};
