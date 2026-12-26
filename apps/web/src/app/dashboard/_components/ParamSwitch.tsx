'use client';

import { startTransition, useOptimistic } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { CurrentPill, pillScope, pillTab } from '@/components/Navigation';
import { useHrefWith } from './useHrefWith';

interface ParamSwitchProps {
  /** What is switched, for screen readers. */
  label: string;
  /** The search parameter that holds the choice. */
  name: string;
  options: { value: string; label: string }[];
  value: string;
  /** The option that is on without the parameter. */
  fallback: string;
  /** Search parameters that belong to what was shown before and go with it. */
  resets?: readonly string[];
}

/**
 * Switches what a page shows through a search parameter, so that a reload or a
 * shared link shows the same. Like the tabs of the navigation, a pressed option is
 * marked at once and the pill slides there.
 */
export const ParamSwitch = ({
  label,
  name,
  options,
  value,
  fallback,
  resets,
}: ParamSwitchProps) => {
  const router = useRouter();
  const hrefWith = useHrefWith();
  const [current, setCurrent] = useOptimistic(value);

  const hrefOf = (option: string) =>
    hrefWith({ [name]: option === fallback ? undefined : option }, resets);

  return (
    <div
      role='group'
      aria-label={label}
      className={cn('relative -mx-3 flex shrink-0 flex-wrap', pillScope)}
    >
      <CurrentPill shown />
      {options.map((option) => (
        <Button
          key={option.value}
          asChild
          variant='ghost'
          className={cn(
            'relative rounded-full px-3 pointer-coarse:h-11',
            option.value === current
              ? [pillTab, 'hover:bg-transparent hover:text-primary dark:hover:bg-transparent']
              : 'text-muted-foreground',
          )}
        >
          <Link
            href={hrefOf(option.value)}
            onNavigate={(event) => {
              event.preventDefault();
              startTransition(() => {
                setCurrent(option.value);
                router.push(hrefOf(option.value), { scroll: false });
              });
            }}
            aria-current={option.value === current ? 'true' : undefined}
          >
            {option.label}
          </Link>
        </Button>
      ))}
    </div>
  );
};
