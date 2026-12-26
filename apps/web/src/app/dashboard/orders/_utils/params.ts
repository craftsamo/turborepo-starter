import type { PageProps } from '@workspace/types/web';
import type { OrderStatus } from '@/types/order';
import { parseStatus, withParams } from '../../_utils';

/** How many orders the list has at first, and how many more it gets each time. */
export const PAGE_SIZE = 50;
/** The most it grows to. */
export const MAX_ORDERS = 500;

/** Search parameters that belong to the orders in the list. They go when it gets others. */
export const LIST_PARAMS = ['order', 'show'] as const;

/** What the orders page shows, as its address says. */
export interface OrdersView {
  status?: OrderStatus;
  /** The order that was chosen. */
  chosen?: number;
  limit: number;
}

/** Reads the search parameters; one that makes no sense is as good as none. */
export async function readView(searchParams: PageProps['searchParams']): Promise<OrdersView> {
  const { status, order, show } = await searchParams;
  return {
    status: parseStatus(status),
    chosen: Number(order) || undefined,
    limit: Math.min(Math.max(Math.trunc(Number(show)) || 0, PAGE_SIZE), MAX_ORDERS),
  };
}

/** The address that shows a view. */
export function toHref({ status, chosen, limit }: OrdersView): string {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (limit > PAGE_SIZE) params.set('show', String(limit));
  if (chosen) params.set('order', String(chosen));
  return withParams('/dashboard/orders', params);
}
