import type { ComponentProps } from 'react';
import { cn } from '@workspace/ui/lib/utils';

interface RoundButtonProps extends ComponentProps<'button'> {
  /** Classes of the surface it lies on. */
  surface?: string;
}

/** A round button on a surface of its own. */
export const RoundButton = ({ surface, className, children, ...props }: RoundButtonProps) => (
  <button
    type='button'
    className={cn(
      'pointer-events-auto relative inline-flex size-11 items-center justify-center rounded-full text-foreground/80 transition-[color,scale] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]',
      className,
    )}
    {...props}
  >
    <span aria-hidden='true' className={cn('absolute inset-0 rounded-full', surface)} />
    <span className='relative flex items-center [&_svg]:size-5 [&_svg]:shrink-0'>{children}</span>
  </button>
);
