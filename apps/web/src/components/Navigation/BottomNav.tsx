'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cva } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';
import { BottomTools } from './BottomTools';
import { findCurrent } from './selectItems';
import { currentFill, currentText, navigationSurfaceVariants, restingText, timing } from './styles';
import type { BottomNavProps } from './types';
import { useDisclosure } from './useDisclosure';
import { useHideOnScroll } from './useHideOnScroll';
import { useNavTools } from './useNavTools';

const barVariants = cva(
  // From `sm` up only the tools are left of it, in the corner.
  'transition-[translate] sm:fixed sm:right-4 sm:bottom-[calc(1rem+env(safe-area-inset-bottom))]',
  {
    variants: {
      variant: {
        docked:
          'max-sm:relative max-sm:flex max-sm:items-stretch max-sm:pb-[env(safe-area-inset-bottom)]',
        /** The box also holds the empty line beside its buttons, which takes no presses. */
        floating:
          'pointer-events-none max-sm:fixed max-sm:inset-x-0 max-sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] max-sm:mx-auto max-sm:flex max-sm:w-[calc(100%-2rem)] max-sm:max-w-80 max-sm:flex-col-reverse max-sm:items-end max-sm:gap-2',
      },
      /** `--bar` is the height of a floating bar with its padding and border. */
      compact: { true: '[--bar:3.375rem]', false: '[--bar:4.125rem]' },
    },
  },
);

/** The fill of the bar, under the tabs and the tools. */
const groundVariants = cva('absolute inset-x-0 bottom-0 sm:hidden', {
  variants: {
    variant: { docked: 'min-h-full border-t', floating: 'min-h-(--bar) rounded-full' },
  },
});

const tabVariants = cva(
  'flex w-full select-none flex-col items-center justify-center text-xs transition-[color,background-color,scale] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:scale-[0.97] [&_svg]:size-5 [&_svg]:shrink-0',
  {
    variants: {
      variant: { docked: 'h-12 gap-1', floating: 'rounded-full' },
      compact: { true: '', false: '' },
      current: { true: '', false: '' },
    },
    compoundVariants: [
      { variant: 'floating', compact: false, className: 'h-14 gap-0.5' },
      { variant: 'floating', compact: true, className: 'h-11' },
      { variant: 'floating', current: true, className: [currentFill, currentText] },
      { variant: 'floating', current: false, className: restingText },
      { variant: 'docked', current: true, className: 'text-foreground' },
      {
        variant: 'docked',
        current: false,
        className: 'text-muted-foreground hover:text-foreground',
      },
    ],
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

  const current = findCurrent(items, pathname);
  const docked = variant === 'docked';
  const slidAway = hidden && !toolbox.open;
  /** Whether a tab is only its icon. */
  const compact = labels === 'hidden';

  return (
    <div className='relative z-40'>
      <div
        data-slot='bottom-bar'
        data-variant={variant}
        data-labels={labels}
        data-bare={tools.length === 0 || undefined}
        data-hidden={(!docked && slidAway) || undefined}
        onFocus={show}
        className={cn(
          barVariants({ variant, compact }),
          timing,
          'max-sm:data-hidden:not-focus-within:translate-y-[calc(100%+1rem+env(safe-area-inset-bottom))]',
        )}
      >
        <nav
          aria-label='Primary'
          className={cn(
            'pointer-events-auto relative z-10 sm:hidden',
            docked ? 'min-w-0 flex-1' : 'w-full border border-transparent p-1',
          )}
        >
          <ul className='flex items-stretch'>
            {items.map((tab) => (
              <li key={tab.href} className='min-w-0 flex-1'>
                <Link
                  href={tab.href}
                  aria-current={tab === current ? 'page' : undefined}
                  {...(tab.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={tabVariants({ variant, compact, current: tab === current })}
                >
                  {tab.icon}
                  <span className={compact ? 'sr-only' : 'max-w-full truncate'}>{tab.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {tools.length > 0 && (
          <div className={cn('relative z-10 flex', docked ? 'items-center max-sm:pr-1' : 'gap-2')}>
            <BottomTools tools={tools} toolbox={toolbox} surface={surface} docked={docked} />
          </div>
        )}

        <span
          aria-hidden='true'
          className={cn(
            navigationSurfaceVariants({ variant, surface }),
            groundVariants({ variant }),
          )}
        />
      </div>
    </div>
  );
};
