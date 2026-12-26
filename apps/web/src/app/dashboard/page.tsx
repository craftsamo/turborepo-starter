import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, PackageCheck } from 'lucide-react';
import type { PageProps } from '@workspace/types/web';
import { Button } from '@workspace/ui/components/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@workspace/ui/components/empty';
import { Heading, HStack } from '@/components';
import { findOrders, getNow, getSales } from '@/server/orders';
import { DashboardPage, OrderRow } from './_components';
import { SalesReport } from './_components/SalesReport';
import { describeWait, parsePeriod } from './_utils';

export const metadata: Metadata = {
  title: 'Overview',
};

export default async function OverviewPage({ searchParams }: PageProps) {
  const { days } = await searchParams;
  const period = parsePeriod(days);
  const [sales, waiting] = await Promise.all([
    getSales(period),
    findOrders({ status: 'to-ship', oldestFirst: true, limit: 5 }),
  ]);
  const now = getNow();

  return (
    <DashboardPage>
      <SalesReport sales={sales} period={period} />
      <section aria-labelledby='ship-first' className='@container'>
        <HStack justify='between' className='pb-2'>
          <Heading id='ship-first' level={3} as='h2'>
            Ship these first
          </Heading>
          <Button asChild variant='ghost' size='sm' className='-mr-2.5'>
            <Link href='/dashboard/orders?status=to-ship'>
              All waiting
              <ArrowRight />
            </Link>
          </Button>
        </HStack>
        {waiting.length > 0 ? (
          <ul>
            {waiting.map((order) => (
              <li key={order.id}>
                <OrderRow order={order} note={describeWait(order.placedAt, now)} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty className='border'>
            <EmptyHeader>
              <EmptyMedia variant='icon'>
                <PackageCheck aria-hidden='true' />
              </EmptyMedia>
              <EmptyTitle>Nothing is waiting</EmptyTitle>
              <EmptyDescription>Every order is on its way.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>
    </DashboardPage>
  );
}
