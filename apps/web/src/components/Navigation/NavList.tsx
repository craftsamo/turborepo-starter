import type { ComponentProps } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@workspace/ui/lib/utils';
import { Link } from '@/i18n/navigation';
import { currentFill, currentText, restingText } from './styles';
import type { NavigationIcons, NavItem } from './types';

interface NavListProps {
  items: NavItem[];
  current?: NavItem;
  icons: NavigationIcons;
  /** Makes the `onNavigate` of the link to `href`. */
  onNavigate: (href: string) => ComponentProps<typeof Link>['onNavigate'];
  className?: string;
}

/** Items of the navigation in rows, the current one on an inset pill like a tab. */
export const NavList = ({ items, current, icons, onNavigate, className }: NavListProps) => {
  const t = useTranslations('navigation');

  return (
    <nav aria-label={t('menu')} className={className}>
      <ul className='flex flex-col gap-0.5'>
        {items.map((item) => (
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
              {item.external && (
                <ArrowUpRight aria-hidden='true' className='text-muted-foreground' />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
};
