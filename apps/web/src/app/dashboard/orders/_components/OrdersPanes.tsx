'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@workspace/ui/lib/utils';
import { Container, Screen, VStack } from '@/components';

interface OrdersPanesProps {
  /** The order that was chosen. */
  chosen?: number;
  /** The order that is open: the chosen one, else the first of the list. */
  open?: number;
  list: ReactNode;
  /** The open order in full. */
  detail: ReactNode;
}

/**
 * The list and an order side by side, each scrolling on its own. Below `md` there is
 * room for one of them: the list, or the order once one was chosen. The list stays
 * in the page all the while, so it is where it was when the reader comes back.
 */
export const OrdersPanes = ({ chosen, open, list, detail }: OrdersPanesProps) => {
  const listRef = useRef<HTMLElement>(null);
  const before = useRef(chosen);

  // Where one takes the place of the other, what had the focus is gone.
  useEffect(() => {
    const left = before.current;
    before.current = chosen;
    if (left === chosen) return;
    const active = document.activeElement;
    if (active && active !== document.body && active.getClientRects().length > 0) return;
    // The order that was left may have gone from the list, such as one that was shipped.
    const target = document.getElementById(chosen ? 'order' : `order-${left}`) ?? listRef.current;
    target?.focus();
  }, [chosen]);

  return (
    <main className='flex min-h-0 flex-1'>
      <Screen
        ref={listRef}
        as='section'
        aria-label='Orders'
        tabIndex={-1}
        className={cn(
          'outline-none md:w-86 md:flex-none lg:w-93 xl:w-104',
          chosen && 'max-md:hidden',
        )}
      >
        <VStack asChild gap={6}>
          <Container className='pt-8 pb-6'>{list}</Container>
        </VStack>
      </Screen>
      <Screen
        // Another order begins at its top.
        key={open}
        as='section'
        aria-labelledby='order'
        className={cn('md:border-l', !chosen && 'max-md:hidden')}
      >
        <VStack asChild gap={8}>
          <Container className='max-w-2xl pt-8 pb-10 md:px-10'>{detail}</Container>
        </VStack>
      </Screen>
    </main>
  );
};
