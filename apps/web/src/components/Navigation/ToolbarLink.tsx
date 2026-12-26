import type { ComponentProps } from 'react';
import Link from 'next/link';
import { cn } from '@workspace/ui/lib/utils';

interface ToolbarLinkProps extends Omit<ComponentProps<typeof Link>, 'href'> {
  /** Whether the current page belongs to it. */
  active: boolean;
  external?: boolean;
  href: string;
  label: string;
}

export const ToolbarLink = ({
  className,
  active,
  external,
  href,
  label,
  ...props
}: ToolbarLinkProps) => (
  <Link
    href={href}
    aria-current={active ? 'page' : undefined}
    className={cn(
      className,
      active &&
        'bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary dark:bg-primary/25 dark:text-foreground dark:hover:bg-primary/30 dark:hover:text-foreground',
    )}
    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    {...props}
  >
    {label}
  </Link>
);
