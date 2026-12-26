'use client';

import { startTransition, useLayoutEffect, useOptimistic, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@workspace/ui/lib/utils';
import { VStack } from '@/components';
import type { Order } from '@/types/order';
import { OrderRow, useHrefWith } from '../../_components';
import { formatDay, groupByDay, STATUS_LABELS } from '../../_utils';

interface OrderListProps {
  /** Newest first. */
  orders: Order[];
  /** The day that is called today. */
  now: Date;
  /** The order that was chosen. */
  chosen?: number;
  /** The one that is open beside the list where nothing was chosen. */
  fallback?: number;
}

/** Orders under the day they were placed on. A pressed one is marked at once. */
export const OrderList = ({ orders, now, chosen, fallback }: OrderListProps) => {
  const router = useRouter();
  const hrefWith = useHrefWith();
  const [marked, setMarked] = useOptimistic(chosen);

  // A page that opens with an order shows where it is in the list, from the first moment on.
  const first = useRef(chosen);
  useLayoutEffect(() => {
    document.getElementById(`order-${first.current}`)?.scrollIntoView({ block: 'center' });
  }, []);

  const hrefOf = (id: number) => hrefWith({ order: String(id) });

  return (
    <VStack gap={6}>
      {groupByDay(orders).map(({ day, orders: placed }) => (
        <section key={day} aria-labelledby={`day-${day}`}>
          <h2 id={`day-${day}`} className='border-b pb-2 text-sm font-semibold'>
            {formatDay(day, now)}
          </h2>
          <ul className='pt-1'>
            {placed.map((order) => (
              <li key={order.id}>
                <OrderRow
                  id={`order-${order.id}`}
                  order={order}
                  note={
                    <span className={cn(order.status === 'to-ship' && 'text-foreground')}>
                      {STATUS_LABELS[order.status]}
                    </span>
                  }
                  href={hrefOf(order.id)}
                  onNavigate={(event) => {
                    event.preventDefault();
                    startTransition(() => {
                      setMarked(order.id);
                      router.push(hrefOf(order.id), { scroll: false });
                    });
                  }}
                  aria-current={order.id === marked ? 'true' : undefined}
                  className={cn(
                    'scroll-mb-[var(--bottom-nav-clearance,0px)] aria-current:bg-foreground/[0.07] dark:aria-current:bg-primary/25',
                    // Beside the list something is always open; on a phone only what was chosen.
                    !marked &&
                      order.id === fallback &&
                      'md:bg-foreground/[0.07] dark:md:bg-primary/25',
                  )}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </VStack>
  );
};
