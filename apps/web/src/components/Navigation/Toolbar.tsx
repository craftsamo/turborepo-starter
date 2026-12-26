'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cva } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';
import Logo from '../../../public/image/logo.svg';
import { Container } from '../Container';
import { HStack } from '../Stack';
import { findCurrent } from './selectItems';
import { currentFill, currentText, navigationSurfaceVariants, restingText } from './styles';
import { TabRow } from './TabRow';
import type { NavItem, ToolbarProps } from './types';

const toolbarVariants = cva('relative z-40', {
  variants: {
    variant: {
      docked: 'border-b pt-[env(safe-area-inset-top)]',
      floating: 'fixed inset-x-0 top-[calc(1.5rem+env(safe-area-inset-top))]',
    },
  },
  defaultVariants: {
    variant: 'docked',
  },
});

const toolbarSurfaceVariants = cva('h-12 sm:h-16', {
  variants: {
    variant: {
      docked: '',
      floating: 'rounded-full px-2',
    },
  },
  defaultVariants: {
    variant: 'docked',
  },
});

/**
 * Top bar shown on every viewport. It always carries the logo, which leads home,
 * and from `sm` up a tab for every other item, which the `BottomNav` has on a
 * phone. The tabs scroll sideways past `visibleTabs`. Docked mode stays in the
 * app-shell flow while floating mode overlays the viewport as an inset capsule.
 * `surface` picks an opaque or a glass fill. Both modes clear the top safe-area
 * inset, which `viewport-fit=cover` lets the page reach on notched devices.
 */
export const Toolbar = ({
  items,
  end,
  variant = 'docked',
  surface = 'solid',
  labels = 'visible',
  visibleTabs = 3,
}: ToolbarProps) => {
  const pathname = usePathname();
  const onlyIcons = labels === 'hidden';

  const tabs = items.filter((item) => item.href !== '/');
  const current = findCurrent(tabs, pathname);

  const renderTab = (tab: NavItem) => (
    <div key={tab.href} role='listitem' className='shrink-0'>
      <Link
        href={tab.href}
        aria-current={tab === current ? 'page' : undefined}
        {...(tab.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        className={cn(
          'flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&_svg]:size-4 [&_svg]:shrink-0',
          onlyIcons ? 'px-0 [&_svg]:size-5' : 'pl-3.5',
          tab === current
            ? [currentFill, currentText]
            : [restingText, 'hover:bg-foreground/[0.04]'],
        )}
      >
        {tab.icon}
        <span className={onlyIcons ? 'sr-only' : undefined}>{tab.label}</span>
      </Link>
    </div>
  );

  return (
    <header
      className={cn(
        toolbarVariants({ variant }),
        variant === 'docked' && navigationSurfaceVariants({ variant, surface }),
      )}
      data-variant={variant}
    >
      <Container>
        <HStack
          asChild
          justify='between'
          className={cn(
            toolbarSurfaceVariants({ variant }),
            variant === 'floating' && navigationSurfaceVariants({ variant, surface }),
          )}
        >
          <div>
            <Link
              href='/'
              className={cn(
                'flex shrink-0 items-center gap-2 rounded-md px-2 py-1.5 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                variant === 'docked' && '-ml-2',
              )}
            >
              <Image className='size-5' src={Logo} alt='turborepo-starter-logo' />
              <p className='text-base font-bold'>Turborepo Starter</p>
            </Link>

            <TabRow
              current={current?.href}
              className={cn(
                'hidden sm:block',
                // Without anything after it, the label of the last tab ends with the column.
                end ? 'sm:mr-4 sm:ml-auto' : variant === 'docked' && 'sm:-mr-4',
              )}
            >
              <nav aria-label='Primary' className='w-max'>
                {/* No `ul`, which may not have the box around the rest. That is as wide as the part
                  of the next tab that shows, and the rest runs out of it. */}
                <div role='list' className='flex gap-0.5'>
                  {tabs.slice(0, visibleTabs).map(renderTab)}
                  {tabs.length > visibleTabs && (
                    <div className={cn('flex gap-0.5', onlyIcons ? 'w-14' : 'w-20')}>
                      {tabs.slice(visibleTabs).map(renderTab)}
                    </div>
                  )}
                </div>
              </nav>
            </TabRow>

            {end && <div className='hidden shrink-0 items-center sm:flex'>{end}</div>}
          </div>
        </HStack>
      </Container>
    </header>
  );
};
