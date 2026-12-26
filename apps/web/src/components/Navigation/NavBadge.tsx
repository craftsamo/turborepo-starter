import type { ReactNode } from 'react';
import { Badge } from '@workspace/ui/components/badge';
import { cn } from '@workspace/ui/lib/utils';
import { hideEmpty } from './styles';

/** The `badge` of a tab. One that turns out empty, such as a count of nothing, does not show. */
export const NavBadge = ({ children, className }: { children: ReactNode; className?: string }) => (
  <Badge
    className={cn(
      'h-4 min-w-4 px-1 py-0 text-[0.6875rem] leading-none tabular-nums',
      hideEmpty,
      className,
    )}
  >
    {children}
  </Badge>
);
