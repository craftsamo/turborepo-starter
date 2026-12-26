import { Mail } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { Heading, Text, VStack } from '@/components';
import type { Order } from '@/types/order';
import { describeOrder, STATUS_LABELS } from '../../_utils';

/** Where an order stands, as a sentence, and what can be done about it. */
export const OrderStanding = ({ order, now }: { order: Order; now: Date }) => (
  <VStack gap={4}>
    <VStack gap={1}>
      <Text variant='eyebrow' className='font-mono uppercase tracking-widest'>
        Order {order.id} / {STATUS_LABELS[order.status]}
      </Text>
      <Heading id='order' level={2} as='h2' tabIndex={-1} className='outline-none'>
        {describeOrder(order, now)}
      </Heading>
    </VStack>
    <Button asChild variant='outline' className='self-start'>
      <a href={`mailto:${order.customer.email}?subject=Your%20order%20${order.id}`}>
        <Mail aria-hidden='true' />
        Write to {order.customer.name.split(' ')[0]}
      </a>
    </Button>
  </VStack>
);
