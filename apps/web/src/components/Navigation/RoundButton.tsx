import type { ComponentProps } from 'react';
import { cn } from '@workspace/ui/lib/utils';

interface RoundButtonProps extends ComponentProps<'button'> {
  /** Classes of the surface it lies on. */
  surface?: string;
}

/** A button on a surface of its own, round until a text widens it. */
export const RoundButton = ({ surface, className, children, ...props }: RoundButtonProps) => (
  <button
    type='button'
    className={cn(
      'pointer-events-auto relative inline-flex h-11 min-w-11 items-center justify-center rounded-full text-sm text-foreground/80 transition-[color,scale] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]',
      className,
    )}
    {...props}
  >
    <span aria-hidden='true' className={cn('absolute inset-0 rounded-full', surface)} />
    <span className='relative flex items-center gap-2 whitespace-nowrap [&_svg]:size-5 [&_svg]:shrink-0'>
      {children}
    </span>
  </button>
);
