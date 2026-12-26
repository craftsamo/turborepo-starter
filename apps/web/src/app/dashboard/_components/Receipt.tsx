import type { ReactNode } from 'react';
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@workspace/ui/components/card';
import { VStack } from '@/components';
import type { Order } from '@/types/order';
import type { Store } from '@/types/store';
import { formatMoney, formatWeekday, toDay } from '../_utils';

/** A line of the bill, with dots that lead from its name to its amount. */
const Line = ({ label, amount }: { label: ReactNode; amount: number }) => (
  <>
    <dt className='flex min-w-0 flex-1 items-baseline after:mx-2 after:min-w-6 after:flex-1 after:border-b-2 after:border-dotted after:border-foreground/25'>
      {label}
    </dt>
    <dd className='tabular-nums'>{formatMoney(amount)}</dd>
  </>
);

/** The slip that goes into the parcel: what a customer sees of the store. */
export const Receipt = ({ store, order }: { store: Store; order: Order }) => (
  <Card
    role='article'
    aria-label={`Receipt of order ${order.id}`}
    className='max-w-md gap-5 rounded-sm py-7 text-sm shadow-[0_1px_2px_rgb(0_0_0/0.06),0_12px_32px_-12px_rgb(0_0_0/0.18)]'
  >
    <CardHeader className='mx-6 items-baseline border-b-2 border-dotted border-foreground/25 px-0 pb-5'>
      <CardTitle className='min-w-0 text-xl leading-tight tracking-tight break-words'>
        {store.name}
      </CardTitle>
      <CardAction className='self-auto font-mono text-xs text-muted-foreground'>
        No. {order.id}
      </CardAction>
    </CardHeader>
    <CardContent>
      <p className='pb-4 text-muted-foreground'>
        For <span className='text-foreground'>{order.customer.name}</span>,{' '}
        {formatWeekday(toDay(order.placedAt))}
      </p>
      <VStack asChild gap={2}>
        <dl>
          {order.items.map(({ product, quantity, price }) => (
            <div key={product} className='flex items-baseline'>
              <Line
                label={quantity > 1 ? `${quantity} × ${product}` : product}
                amount={price * quantity}
              />
            </div>
          ))}
          <div className='flex items-baseline pt-2 font-semibold'>
            <Line label='Total' amount={order.total} />
          </div>
        </dl>
      </VStack>
    </CardContent>
    <CardFooter className='mx-6 mt-2 border-t-2 border-dotted border-foreground/25 px-0 pt-5'>
      <p className='min-w-0 text-pretty break-words whitespace-pre-line'>{store.message}</p>
    </CardFooter>
  </Card>
);
