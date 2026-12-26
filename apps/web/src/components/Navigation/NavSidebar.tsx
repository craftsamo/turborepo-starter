'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@workspace/ui/components/sidebar';
import { cn } from '@workspace/ui/lib/utils';
import { groupBy } from '@/lib/groupBy';
import { Brand } from './Brand';
import { CurrentPill, pillScope } from './CurrentPill';
import { NavBadge } from './NavBadge';
import { findCurrent } from './selectItems';
import { spring } from './styles';
import type { NavItem } from './types';
import { useActivePath } from './useActivePath';
import { useNavTools } from './useNavTools';

interface NavSidebarProps {
  items: NavItem[];
  /** Who is signed in, shown at the foot. Of it, a compact sidebar has room for the first 2rem. */
  account: ReactNode;
}

/** The height of its rows, a little more for a finger, and corners parallel to those of the rows. */
const panelClass =
  '[--row:2.5rem] pointer-coarse:[--row:2.75rem] [&>[data-slot=sidebar-inner]]:overflow-hidden [&>[data-slot=sidebar-inner]]:rounded-[1.8125rem]!';

/**
 * The button is at the end of the first row. A compact sidebar has no room for it beside
 * the logo, so there it pops out and floats next to the panel, in the padding of the page.
 * Its right edge goes ahead of its left one, which stretches it on the way.
 */
const toggleClass = cn(
  spring,
  'absolute right-4.75 left-[calc(100%-3.4375rem)] size-auto h-9 rounded-full border border-transparent text-sidebar-foreground/80 transition-[left,right,background-color,border-color,box-shadow] duration-200 ease-out hover:bg-sidebar-accent dark:hover:bg-sidebar-accent [&_svg]:size-4.5!',
  'group-data-[collapsible=icon]:-right-8 group-data-[collapsible=icon]:left-[calc(100%-0.25rem)] group-data-[collapsible=icon]:border-sidebar-border group-data-[collapsible=icon]:bg-sidebar group-data-[collapsible=icon]:shadow-sm',
  'group-data-[collapsible=icon]:[transition:right_600ms_var(--spring)_120ms,left_600ms_var(--spring)_160ms,background-color_100ms,border-color_100ms_120ms,box-shadow_200ms_160ms]',
  // Around it a finger has a little more to hit.
  'after:absolute after:-inset-1.25',
);

/** A row has the same height and the same padding in both forms, so its icon stays where it is. */
const rowClass =
  'h-(--row) gap-3 rounded-full px-2.5 group-data-[collapsible=icon]:h-(--row)! group-data-[collapsible=icon]:w-10! group-data-[collapsible=icon]:px-2.5! [&>svg]:size-5';

/** Words go before the room for them does. */
const fadeClass = 'transition-opacity duration-100 group-data-[collapsible=icon]:opacity-0';

/**
 * In a compact sidebar the heading of a group turns into a line, halfway between the rows
 * above and below it.
 */
const lineClass =
  'absolute inset-x-0 mx-0 origin-left -translate-y-1 scale-x-0 transition-[scale] duration-100 group-data-[collapsible=icon]:scale-x-100 group-data-[collapsible=icon]:delay-100 group-data-[collapsible=icon]:duration-200 data-[orientation=horizontal]:w-auto';

/** The current row lies on the pill that slides to it, and has a fill only where there is none. */
const currentRowClass =
  'data-[active=true]:text-primary dark:data-[active=true]:text-foreground data-[active=true]:[anchor-name:--current-tab] supports-[anchor-name:--a]:data-[active=true]:bg-transparent';

/** The tooltip of an icon, which a compact sidebar has in place of the word. */
const nameBeside = (name: string) => ({ children: name, className: 'motion-reduce:animate-none' });

/**
 * Every item on a wide screen, under the headings of their groups, with the tools and
 * the account at its foot. Its button makes it compact and pops out of it: the logo and
 * the icons stay where they are, and the names of the icons come up beside them. It
 * belongs into a `SidebarShell`.
 */
export const NavSidebar = ({ items, account }: NavSidebarProps) => {
  const id = useId();
  const { path, goTo } = useActivePath();
  const { isMobile, open } = useSidebar();
  const tools = useNavTools();
  const current = findCurrent(items, path);
  const groups = Array.from(groupBy(items, ({ group }) => group));

  // Instead of a sidebar that slides in, a phone has the bottom bar with its menu.
  if (isMobile) return null;

  return (
    <header className='hidden lg:contents'>
      <Sidebar variant='floating' collapsible='icon' className={panelClass}>
        <SidebarHeader className='flex-row items-center'>
          <Brand
            onNavigate={goTo('/')}
            className='z-10 mr-10 min-w-10 shrink gap-3 sm:px-2.5 [&>p]:transition-opacity [&>p]:duration-100 group-data-[collapsible=icon]:[&>p]:opacity-0'
          />
          <SidebarTrigger aria-expanded={open} className={toggleClass} />
        </SidebarHeader>
        <SidebarContent className='no-scrollbar group-data-[collapsible=icon]:overflow-y-auto'>
          <nav aria-label='Primary' className={cn('relative', pillScope)}>
            <CurrentPill shown={!!current} />
            {groups.map(([group, grouped], index) => (
              <SidebarGroup key={group ?? ''} className='py-1'>
                {group && (
                  <SidebarGroupLabel
                    id={`${id}-${index}`}
                    className='relative px-2.5 group-data-[collapsible=icon]:mt-0 group-data-[collapsible=icon]:opacity-100'
                  >
                    <span className={fadeClass}>{group}</span>
                    <SidebarSeparator className={lineClass} />
                  </SidebarGroupLabel>
                )}
                <SidebarGroupContent>
                  <SidebarMenu aria-labelledby={group ? `${id}-${index}` : undefined}>
                    {grouped.map((item) => (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton
                          asChild
                          isActive={item === current}
                          tooltip={nameBeside(item.label)}
                          // It says the same as the link, so it is not read out on top of it.
                          aria-describedby={undefined}
                          className={cn(rowClass, currentRowClass)}
                        >
                          <Link
                            href={item.href}
                            onNavigate={goTo(item.href)}
                            aria-current={item === current ? 'page' : undefined}
                            {...(item.external
                              ? { target: '_blank', rel: 'noopener noreferrer' }
                              : {})}
                          >
                            {item.icon}
                            <span className={cn('flex-1 truncate', fadeClass)}>{item.label}</span>
                            {item.external && (
                              <ArrowUpRight aria-hidden='true' className='text-muted-foreground' />
                            )}
                            {item.badge && (
                              <>
                                <SidebarMenuBadge className='inset-y-0! right-2 my-auto text-muted-foreground'>
                                  {item.badge}
                                </SidebarMenuBadge>
                                {/* A compact sidebar hides that one. The count is on the icon then,
                                    like on the tabs of a phone. */}
                                <NavBadge className='absolute top-0.5 -right-0.5 group-not-data-[collapsible=icon]:hidden'>
                                  {item.badge}
                                </NavBadge>
                              </>
                            )}
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </nav>
        </SidebarContent>
        <SidebarSeparator className='data-[orientation=horizontal]:w-auto' />
        <SidebarFooter>
          <SidebarMenu>
            {tools.map(({ id: key, label, icon, text, onPress }) => (
              <SidebarMenuItem key={key}>
                <SidebarMenuButton
                  aria-label={label}
                  aria-describedby={undefined}
                  tooltip={nameBeside(label)}
                  onClick={onPress}
                  className={rowClass}
                >
                  {icon}
                  <span className={fadeClass}>{text}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
          <div className='overflow-hidden px-1'>{account}</div>
        </SidebarFooter>
      </Sidebar>
    </header>
  );
};
