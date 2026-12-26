import type { ComponentProps, ReactNode } from 'react';
import Link from 'next/link';
import { Item, ItemContent, ItemDescription, ItemTitle } from '@workspace/ui/components/item';
import { cn } from '@workspace/ui/lib/utils';
import type { Order } from '@/types/order';
import { describeItems, formatMoney } from '../_utils';

interface OrderRowProps extends Omit<ComponentProps<typeof Link>, 'href'> {
  order: Order;
  /** What the list is about, such as how long the order has waited. */
  note: ReactNode;
  /** Where the order is shown in full; its own page unless told otherwise. */
  href?: string;
}

/**
 * An order in a list, as a link to all of it. Its four parts stand in two lines, or
 * in one where the list, a `@container`, is wide enough for that.
 */
export const OrderRow = ({
  order,
  note,
  href = `/dashboard/orders?order=${order.id}`,
  className,
  ...props
}: OrderRowProps) => (
  <Item
    asChild
    size='sm'
    className={cn('-mx-3 flex-nowrap items-baseline gap-4 rounded-2xl px-3', className)}
  >
    <Link
      href={href}
      // A long list would ask for every order that scrolls by, and gain nothing: a page that is made
      // on demand has no more than its frame to fetch ahead.
      prefetch={false}
      {...props}
    >
      <ItemContent className='min-w-0 @2xl:grid @2xl:grid-cols-[2fr_3fr] @2xl:items-baseline'>
        <ItemTitle className='block w-auto truncate text-base'>{order.customer.name}</ItemTitle>
        <ItemDescription className='line-clamp-1'>{describeItems(order.items)}</ItemDescription>
      </ItemContent>
      <ItemContent className='text-right @2xl:grid @2xl:grid-cols-[8rem_6rem] @2xl:items-baseline'>
        <ItemTitle className='w-auto justify-end text-base tabular-nums @2xl:order-last'>
          {formatMoney(order.total)}
        </ItemTitle>
        <ItemDescription className='@2xl:text-left'>{note}</ItemDescription>
      </ItemContent>
    </Link>
  </Item>
);
