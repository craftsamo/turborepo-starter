'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cva } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';
import { BottomMenu, MenuButton, Scrim } from './BottomMenu';
import { BottomTools } from './BottomTools';
import { CurrentPill, pillScope, pillTab } from './CurrentPill';
import { NavBadge } from './NavBadge';
import { NavList } from './NavList';
import { findCurrent, pickTabs } from './selectItems';
import { restingText, timing } from './styles';
import type { BottomNavProps } from './types';
import { useActivePath } from './useActivePath';
import { useDisclosure } from './useDisclosure';
import { useHideOnScroll } from './useHideOnScroll';
import { useNavTools } from './useNavTools';

/** From `sm` up the `Toolbar` has the tabs. */
const PHONE = '(width < 40rem)';

const barVariants = cva(
  // From `sm` up only the tools are left of it, in the corner.
  'group/bar transition-[translate] sm:fixed sm:right-4 sm:bottom-[calc(1rem+env(safe-area-inset-bottom))]',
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
      { variant: 'floating', current: true, className: pillTab },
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
 * with up to four tabs, like the iOS tab bar, the tools and a button for the
 * menu, which has every item; from `sm` up, where the `Toolbar` has the tabs, it
 * is the tools alone, in the corner.
 *
 * Opening the menu, the bar itself grows upwards into it: the tabs and the tools
 * go, and the button moves into its corner. The button shows only when the menu
 * has more than the tabs, be it only a `menuHeader`. The tools are not
 * destinations, so they stay outside the landmarks (see `useNavTools`).
 *
 * Docked, the bar stays in the app-shell flow with everything in one row, and
 * never hides; floating, it overlays the page with the buttons above it, and
 * slides away while the page scrolls down (see `useHideOnScroll`). Both honor the
 * safe-area inset.
 */
export const BottomNav = ({
  items,
  menuHeader,
  variant = 'docked',
  surface = 'solid',
  labels = 'visible',
  icons = 'visible',
  toolLabels = 'hidden',
  hideOnScroll = true,
  toolsHideOnScroll = false,
}: BottomNavProps) => {
  const { path, goTo } = useActivePath();
  const tools = useNavTools();
  const menu = useDisclosure(PHONE);
  const toolbox = useDisclosure();
  const { hidden, show } = useHideOnScroll(usePathname());

  const tabs = pickTabs(items);
  const currentTab = findCurrent(tabs, path);
  const current = findCurrent(items, path);
  const hasMenu = tabs.length < items.length || !!menuHeader;
  const hasButtons = hasMenu || tools.length > 0;

  const docked = variant === 'docked';
  const slidAway = hidden && !menu.open && !toolbox.open;
  /** Whether a tab is only its icon or only its label, and not one over the other. */
  const compact = labels === 'hidden' || icons === 'hidden';
  const onlyIcons = icons === 'visible' && labels === 'hidden';
  /** The tabs and the tools go before the menu comes, so the two are never read at once. */
  const givesWay =
    'transition-opacity delay-75 duration-200 group-data-open/bar:opacity-0 group-data-open/bar:delay-0 group-data-open/bar:duration-100';

  return (
    <div {...menu.root} className='relative z-40'>
      <Scrim open={menu.open} onPress={menu.close} />
      <div
        data-slot='bottom-bar'
        data-variant={variant}
        data-compact={compact || undefined}
        data-bare={!hasButtons || undefined}
        data-open={menu.open || undefined}
        data-hidden={(!docked && hideOnScroll && slidAway) || undefined}
        data-tools-hidden={(toolsHideOnScroll && slidAway) || undefined}
        onFocus={show}
        className={cn(
          barVariants({ variant, compact }),
          timing,
          'max-sm:data-hidden:not-focus-within:translate-y-[calc(100%+1rem+env(safe-area-inset-bottom))]',
          'sm:data-tools-hidden:not-focus-within:translate-y-[calc(100%+1rem+env(safe-area-inset-bottom))]',
        )}
      >
        <nav
          aria-label='Primary'
          inert={menu.open}
          className={cn(
            'pointer-events-auto relative z-10 sm:hidden',
            docked ? 'min-w-0 flex-1' : ['w-full border border-transparent p-1', pillScope],
            givesWay,
          )}
        >
          <CurrentPill shown={!docked && !!currentTab} />
          <ul className='relative flex items-stretch'>
            {tabs.map((tab) => (
              <li key={tab.href} className='min-w-0 flex-1'>
                <Link
                  href={tab.href}
                  onNavigate={goTo(tab.href)}
                  aria-current={tab === currentTab ? 'page' : undefined}
                  {...(tab.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                  className={cn(
                    tabVariants({ variant, compact, current: tab === currentTab }),
                    'relative',
                    icons === 'hidden' && 'flex-row gap-1.5 text-sm',
                  )}
                >
                  {icons === 'visible' && tab.icon}
                  <span className={onlyIcons ? 'sr-only' : 'max-w-full truncate'}>{tab.label}</span>
                  {tab.badge && (
                    <NavBadge
                      className={cn(icons === 'visible' && 'absolute top-1 left-1/2 ml-1.5')}
                    >
                      {tab.badge}
                    </NavBadge>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {hasButtons && (
          <div className={cn('relative z-10 flex', docked ? 'items-center max-sm:pr-1' : 'gap-2')}>
            <div inert={menu.open} className={givesWay}>
              <BottomTools
                tools={tools}
                toolbox={toolbox}
                surface={surface}
                docked={docked}
                icons={icons}
                toolLabels={toolLabels}
              />
            </div>
            {hasMenu && (
              <MenuButton
                variant={variant}
                surface={surface}
                current={!menu.open && !!current && !currentTab}
                {...menu.button}
              />
            )}
          </div>
        )}

        <BottomMenu variant={variant} surface={surface} header={menuHeader} content={menu.content}>
          {/* Items that go on below the edge fade there, so the list is seen to scroll. */}
          <NavList
            label='Menu'
            items={items}
            current={current}
            icons={icons}
            onNavigate={(href) => (event) => {
              menu.close();
              goTo(href)(event);
            }}
            className='min-h-0 flex-1 overflow-y-auto overscroll-contain p-3 [mask-image:linear-gradient(to_top,transparent,black_0.75rem)]'
          />
        </BottomMenu>
      </div>
    </div>
  );
};
