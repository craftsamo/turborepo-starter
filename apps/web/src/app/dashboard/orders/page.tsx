import type { Metadata } from 'next';
import Link from 'next/link';
import { Inbox, Package, SearchX } from 'lucide-react';
import type { PageProps } from '@workspace/types/web';
import { Button } from '@workspace/ui/components/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@workspace/ui/components/empty';
import { VStack } from '@/components';
import { countOrders, findOrders, getNow, getOrder } from '@/server/orders';
import { getStore } from '@/server/store';
import { PageHeading, ParamSwitch, Receipt } from '../_components';
import { describeOrders, formatCount, STATUS_LABELS } from '../_utils';
import { BackToList, OrderList, OrderSearch, OrdersPanes, OrderStanding } from './_components';
import { LIST_PARAMS, MAX_ORDERS, PAGE_SIZE, readView, toHref } from './_utils';

const ANY_STATUS = 'all';

const statusOptions = [
  { value: ANY_STATUS, label: 'All' },
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { chosen } = await readView(searchParams);
  return { title: chosen ? `Order ${chosen}` : 'Orders' };
}

export default async function OrdersPage({ searchParams }: PageProps) {
  const view = await readView(searchParams);
  const { status, search, chosen, limit } = view;
  const [total, waiting, found, orders, store] = await Promise.all([
    countOrders(),
    countOrders({ status: 'to-ship' }),
    countOrders({ status, search }),
    findOrders({ status, search, limit }),
    getStore(),
  ]);
  const order = chosen ? await getOrder(chosen) : orders[0];
  const now = getNow();
  const isFiltered = !!status || !!search;

  return (
    <OrdersPanes
      chosen={chosen}
      open={order?.id}
      list={
        <>
          <PageHeading
            eyebrow={`Orders / ${formatCount(total)} total`}
            title={describeOrders(isFiltered ? found : waiting, status ?? 'to-ship', search)}
          />
          <VStack gap={3}>
            <OrderSearch />
            <ParamSwitch
              label='Status'
              name='status'
              options={statusOptions}
              value={status ?? ANY_STATUS}
              fallback={ANY_STATUS}
              resets={LIST_PARAMS}
            />
          </VStack>
          {found > 0 ? (
            <OrderList orders={orders} now={now} chosen={chosen} fallback={order?.id} />
          ) : (
            <Empty className='border'>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  {search ? <SearchX aria-hidden='true' /> : <Inbox aria-hidden='true' />}
                </EmptyMedia>
                <EmptyDescription>
                  {search
                    ? 'Try another name, item or number.'
                    : 'They show up here as they come in.'}
                </EmptyDescription>
              </EmptyHeader>
              {isFiltered && (
                <EmptyContent>
                  <Button asChild variant='outline' size='sm'>
                    <Link href='/dashboard/orders'>Show all orders</Link>
                  </Button>
                </EmptyContent>
              )}
            </Empty>
          )}
          {found > limit && limit < MAX_ORDERS && (
            <Button asChild variant='outline' className='self-center rounded-full'>
              <Link href={toHref({ ...view, limit: limit + PAGE_SIZE })} scroll={false}>
                Show {Math.min(PAGE_SIZE, found - limit)} more
              </Link>
            </Button>
          )}
        </>
      }
      detail={
        <>
          <BackToList href={toHref({ ...view, chosen: undefined })} />
          {order ? (
            <>
              <OrderStanding order={order} now={now} />
              <Receipt store={store} order={order} />
            </>
          ) : (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  <Package aria-hidden='true' />
                </EmptyMedia>
                <EmptyTitle id='order' tabIndex={-1} className='outline-none'>
                  {chosen ? `There is no order ${chosen}.` : 'No order is open.'}
                </EmptyTitle>
              </EmptyHeader>
            </Empty>
          )}
        </>
      }
    />
  );
}
