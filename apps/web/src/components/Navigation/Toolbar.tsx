'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cva } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';
import Logo from '../../../public/image/logo.svg';
import { Container } from '../Container';
import { CurrentPill, pillScope, pillTab } from './CurrentPill';
import { NavBadge } from './NavBadge';
import { findCurrent } from './selectItems';
import { navigationSurfaceVariants, restingText, timing } from './styles';
import { TabRow } from './TabRow';
import type { NavItem, ToolbarProps } from './types';
import { useActivePath } from './useActivePath';
import { useHideOnScroll } from './useHideOnScroll';

const toolbarVariants = cva('relative z-40 border-b bg-background pt-[env(safe-area-inset-top)]', {
  variants: {
    variant: {
      docked: '',
      floating:
        'transition-[translate] sm:pointer-events-none sm:fixed sm:inset-x-0 sm:top-[calc(1rem+env(safe-area-inset-top))] sm:border-0 sm:bg-transparent sm:px-4 sm:pt-0 sm:data-hidden:not-focus-within:-translate-y-[calc(100%+1rem+env(safe-area-inset-top))]',
    },
  },
});

/** The content of the bar, on the column of the page or as wide as it is itself. */
const contentVariants = cva('relative flex h-12 items-center', {
  variants: {
    variant: {
      docked: 'sm:h-16',
      floating:
        'sm:pointer-events-auto sm:h-14 sm:w-fit sm:max-w-[min(100%,68rem)] sm:px-2 lg:px-2',
    },
  },
});

/**
 * Top bar shown on every viewport. It always carries the logo, which leads home,
 * and from `sm` up a tab for every other item, which the `BottomNav` has on a
 * phone. The tabs scroll sideways past `visibleTabs`.
 *
 * Docked, it stays in the app-shell flow, on the column of the page; floating, it
 * is a capsule in the middle, as wide as what it carries and at most as that
 * column, and slides away while the page scrolls down (see `useHideOnScroll`).
 * Below `sm` it is always docked, since a capsule with only the logo would cover
 * more than it shows. Both clear the top safe-area inset, which
 * `viewport-fit=cover` lets the page reach on notched devices.
 */
export const Toolbar = ({
  items,
  end,
  variant = 'docked',
  surface = 'solid',
  labels = 'visible',
  icons = 'visible',
  visibleTabs = 3,
  hideOnScroll = true,
}: ToolbarProps) => {
  const { path, goTo } = useActivePath();
  const { hidden, show } = useHideOnScroll(usePathname());
  const docked = variant === 'docked';
  const onlyIcons = icons === 'visible' && labels === 'hidden';

  const tabs = items.filter((item) => item.href !== '/');
  const current = findCurrent(tabs, path);

  const renderTab = (tab: NavItem) => (
    <div key={tab.href} role='listitem' className='shrink-0'>
      <Link
        href={tab.href}
        onNavigate={goTo(tab.href)}
        aria-current={tab === current ? 'page' : undefined}
        {...(tab.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className={cn(
          'flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-4 [&_svg]:shrink-0',
          icons === 'visible' && (onlyIcons ? 'px-0 [&_svg]:size-5' : 'pl-3.5'),
          tab === current ? pillTab : [restingText, 'hover:bg-foreground/[0.04]'],
        )}
      >
        {icons === 'visible' && tab.icon}
        <span className={onlyIcons ? 'sr-only' : undefined}>{tab.label}</span>
        {tab.badge && <NavBadge>{tab.badge}</NavBadge>}
      </Link>
    </div>
  );

  return (
    <header
      data-slot='toolbar'
      data-variant={variant}
      data-hidden={(!docked && hideOnScroll && hidden) || undefined}
      onFocus={show}
      className={cn(
        toolbarVariants({ variant }),
        docked ? navigationSurfaceVariants({ variant, surface }) : timing,
      )}
    >
      <Container className={contentVariants({ variant })}>
        {!docked && (
          <span
            aria-hidden='true'
            className={cn(
              navigationSurfaceVariants({ variant, surface }),
              'absolute inset-0 hidden rounded-full sm:block',
            )}
          />
        )}
        <Link
          href='/'
          onNavigate={goTo('/')}
          className={cn(
            'relative -ml-2 flex h-10 shrink-0 items-center gap-2 rounded-full px-2 transition-colors hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-1 sm:pl-3',
            docked ? 'sm:-ml-3' : 'sm:ml-0',
          )}
        >
          <Image className='size-5' src={Logo} alt='turborepo-starter-logo' />
          <p className='text-base font-bold sm:text-sm'>Turborepo Starter</p>
        </Link>

        <TabRow
          current={current?.href}
          className={cn(
            'hidden sm:block',
            docked && 'sm:ml-auto',
            // Without anything after it, the label of the last tab ends with the column.
            end ? 'sm:mr-4' : docked && 'sm:-mr-4',
          )}
        >
          <div className={cn('relative w-max', pillScope)}>
            <CurrentPill shown={!!current} />
            <nav aria-label='Primary'>
              {/* No `ul`, which may not have the box around the rest. That is as wide as the part
                  of the next tab that shows, and the rest runs out of it. */}
              <div role='list' className='relative flex gap-0.5'>
                {tabs.slice(0, visibleTabs).map(renderTab)}
                {tabs.length > visibleTabs && (
                  <div className={cn('flex gap-0.5', onlyIcons ? 'w-14' : 'w-20')}>
                    {tabs.slice(visibleTabs).map(renderTab)}
                  </div>
                )}
              </div>
            </nav>
          </div>
        </TabRow>

        {end && <div className='relative hidden shrink-0 items-center sm:flex'>{end}</div>}
      </Container>
    </header>
  );
};
