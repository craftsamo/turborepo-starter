import { LoaderCircle } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';

/**
 * The turning mark shown on a control that is waiting for something outside
 * the page: the wallet, or the next document. Decorative — the control itself
 * carries `aria-busy`, and its text says what is being waited for.
 */
export const Spinner = ({ className }: { className?: string }) => (
  <LoaderCircle data-slot='spinner' aria-hidden='true' className={cn('animate-spin', className)} />
);
