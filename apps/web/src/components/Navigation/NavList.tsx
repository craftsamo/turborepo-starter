import { useId, type ComponentProps } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';
import { groupBy } from '@/lib/groupBy';
import { currentFill, currentText, hideEmpty, restingText } from './styles';
import type { NavigationIcons, NavItem } from './types';

interface NavListProps {
  /** Name of the landmark. */
  label: string;
  items: NavItem[];
  current?: NavItem;
  icons: NavigationIcons;
  /** Makes the `onNavigate` of the link to `href`. */
  onNavigate: (href: string) => ComponentProps<typeof Link>['onNavigate'];
  className?: string;
}

/**
 * Items of the navigation in rows, under the headings of their groups, the current
 * one on an inset pill like a tab.
 */
export const NavList = ({ label, items, current, icons, onNavigate, className }: NavListProps) => {
  const id = useId();
  const groups = Array.from(groupBy(items, ({ group }) => group));

  return (
    <nav aria-label={label} className={className}>
      <div className='flex flex-col gap-4'>
        {groups.map(([group, grouped], index) => (
          <div key={group ?? ''}>
            {group && (
              <p id={`${id}-${index}`} className='px-3.5 pb-1 text-xs text-muted-foreground'>
                {group}
              </p>
            )}
            <ul
              aria-labelledby={group ? `${id}-${index}` : undefined}
              className='flex flex-col gap-0.5'
            >
              {grouped.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onNavigate={onNavigate(item.href)}
                    aria-current={item === current ? 'page' : undefined}
                    {...(item.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className={cn(
                      'flex h-12 select-none items-center gap-3.5 rounded-[1.375rem] px-3.5 transition-[color,background-color,scale] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:scale-[0.98] [&_svg]:size-5 [&_svg]:shrink-0',
                      item === current
                        ? [currentFill, currentText]
                        : [restingText, 'hover:bg-foreground/[0.04]'],
                    )}
                  >
                    {icons === 'visible' && item.icon}
                    <span className='min-w-0 flex-1 truncate'>{item.label}</span>
                    {item.badge && (
                      <span className={cn('text-xs text-muted-foreground tabular-nums', hideEmpty)}>
                        {item.badge}
                      </span>
                    )}
                    {item.external && (
                      <ArrowUpRight aria-hidden='true' className='text-muted-foreground' />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </nav>
  );
};
