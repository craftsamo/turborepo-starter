'use client';

import { startTransition, useOptimistic } from 'react';
import { unstable_rethrow, useRouter, useSearchParams } from 'next/navigation';
import { Mail } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { toast } from '@workspace/ui/components/sonner';
import { Heading, HStack, Text, VStack } from '@/components';
import type { Order } from '@/types/order';
import { useHrefWith } from '../../_components';
import { describeOrder, STATUS_LABELS } from '../../_utils';
import { changeOrderStatus } from '../actions';

/** Where an order stands, as a sentence, and what can be done about it. */
export const OrderStanding = ({ order, now }: { order: Order; now: Date }) => {
  const router = useRouter();
  const hrefWith = useHrefWith();
  const isChosen = useSearchParams().has('order');
  const [status, setStatus] = useOptimistic(order.status);
  const waits = status === 'to-ship';

  const toggle = () =>
    startTransition(async () => {
      const next = waits ? 'shipped' : 'to-ship';
      setStatus(next);
      // The first order of a list is open without being chosen. Choosing it now keeps it open, to be
      // looked at and taken back, when its new status takes it out of the list.
      if (!isChosen) router.replace(hrefWith({ order: String(order.id) }), { scroll: false });
      try {
        await changeOrderStatus(order.id, next);
      } catch (error) {
        unstable_rethrow(error); // Next.js redirects by an error, such as to a sign-in page.
        toast.error('The order could not be changed. Try again.');
      }
    });

  return (
    <VStack gap={4}>
      <VStack gap={1}>
        <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
          Order {order.id} / {STATUS_LABELS[status]}
        </Text>
        <Heading id='order' level={2} as='h2' tabIndex={-1} className='outline-none'>
          <span aria-live='polite'>{describeOrder({ ...order, status }, now)}</span>
        </Heading>
      </VStack>
      <HStack gap={2} wrap>
        {status !== 'refunded' && (
          <Button variant={waits ? 'default' : 'outline'} onClick={toggle}>
            {waits ? 'Mark as shipped' : 'Not shipped yet'}
          </Button>
        )}
        <Button asChild variant='ghost' className='first:-ml-3'>
          <a href={`mailto:${order.customer.email}?subject=Your%20order%20${order.id}`}>
            <Mail aria-hidden='true' />
            Write to {order.customer.name.split(' ')[0]}
          </a>
        </Button>
      </HStack>
    </VStack>
  );
};
