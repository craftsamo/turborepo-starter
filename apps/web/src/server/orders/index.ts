import 'server-only';
import { readChanges, writeChanges } from '@/server/changes';
import { requireUser } from '@/server/session';
import type { Order, OrderStatus, Sales, SalesDay } from '@/types/order';
import { createSampleOrders, SAMPLE_NOW } from './sample';

/**
 * Everything the dashboard reads and changes of orders. Pages know only these
 * functions, so a real data source replaces their bodies and nothing else. Whatever
 * touches an order asks who is signed in first, so that no page can forget to.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const orders = createSampleOrders();

/** The current time as the store sees it. The sample's stands still. */
export function getNow(): Date {
  return SAMPLE_NOW;
}

export interface OrderFilter {
  status?: OrderStatus;
  /** Words that all have to be in the number, the customer or the items. */
  search?: string;
}

const searchableText = ({ id, customer, items }: Order) =>
  [id, customer.name, customer.email, ...items.map((item) => item.product)].join(' ').toLowerCase();

/** The orders as this visitor has them, newest first. */
async function readOrders({ status, search = '' }: OrderFilter = {}): Promise<Order[]> {
  await requireUser();
  const changed = new Map((await readChanges()).statuses);
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return orders
    .map((order) => ({ ...order, status: changed.get(order.id) ?? order.status }))
    .filter((order) => !status || order.status === status)
    .filter((order) => words.every((word) => searchableText(order).includes(word)));
}

export async function countOrders(filter?: OrderFilter): Promise<number> {
  return (await readOrders(filter)).length;
}

interface OrderQuery extends OrderFilter {
  limit: number;
  /** Newest first unless told otherwise. */
  oldestFirst?: boolean;
}

export async function findOrders({ limit, oldestFirst, ...filter }: OrderQuery): Promise<Order[]> {
  const found = await readOrders(filter);
  return (oldestFirst ? found.toReversed() : found).slice(0, limit);
}

export async function getOrder(id: number): Promise<Order | undefined> {
  return (await readOrders()).find((order) => order.id === id);
}

export async function saveOrderStatus(id: number, status: OrderStatus): Promise<void> {
  await requireUser();
  const { statuses } = await readChanges();
  await writeChanges({ statuses: [...statuses.filter(([other]) => other !== id), [id, status]] });
}

/** What was sold from the start of a day up to a moment, `days` days later at most. */
function readSales(start: number, days: number, end: number): SalesDay[] {
  const sales = Array.from({ length: days }, (_, index) => ({
    day: new Date(start + index * DAY_MS).toISOString().slice(0, 10),
    revenue: 0,
    orders: 0,
  }));
  for (const { placedAt, status, total } of orders) {
    const moment = Date.parse(placedAt);
    if (status === 'refunded' || moment < start || moment > end) continue;
    const sold = sales[Math.floor((moment - start) / DAY_MS)]!;
    sold.revenue += total;
    sold.orders += 1;
  }
  return sales;
}

/**
 * The sales of the last `days` days, today included, and of as many days before
 * them. Today is not over, so the last day before counts up to the same time.
 */
export async function getSales(days: number): Promise<Sales> {
  await requireUser();
  const now = getNow().getTime();
  // Days are those of UTC here, like in the pages.
  const start = Math.floor(now / DAY_MS) * DAY_MS - (days - 1) * DAY_MS;
  const length = days * DAY_MS;
  return {
    current: readSales(start, days, now),
    previous: readSales(start - length, days, now - length),
  };
}
