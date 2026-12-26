import type { Order, OrderItem, OrderStatus } from '@/types/order';
import { daysAgo, formatCount, toDay } from './format';

/** What can be said of orders with a status, about one and about any other number of them. */
const STATUS_SENTENCES: Record<OrderStatus, [one: string, many: string]> = {
  'to-ship': ['is waiting to ship', 'are waiting to ship'],
  shipped: ['has been shipped', 'have been shipped'],
  refunded: ['was refunded', 'were refunded'],
};

/** How many orders there are, as a sentence about their status or about what was searched for. */
export function describeOrders(count: number, status: OrderStatus, search?: string): string {
  const [one, many] = search
    ? [`matches “${search}”`, `match “${search}”`]
    : STATUS_SENTENCES[status];
  if (count === 0) return `No order ${one}.`;
  return count === 1 ? `1 order ${one}.` : `${formatCount(count)} orders ${many}.`;
}

/** Where an order stands, as a sentence about its customer. */
export function describeOrder({ status, customer, placedAt }: Order, now: Date): string {
  if (status === 'shipped') return `Shipped to ${customer.name}.`;
  if (status === 'refunded') return `Refunded to ${customer.name}.`;
  const days = daysAgo(toDay(placedAt), now);
  if (days === 0) return `${customer.name} ordered today.`;
  return `${customer.name} has waited ${days === 1 ? 'a day' : `${days} days`}.`;
}

/** How much a value changed, in whole percent, or null with nothing to compare it with. */
export function percentChange(current: number, previous: number): number | null {
  if (current === previous) return 0;
  return previous === 0 ? null : Math.round((current / previous - 1) * 100);
}

/** A change as a signed figure, such as `+17%` or `−4%`. */
export function formatChange(percent: number): string {
  if (percent === 0) return '0%';
  return `${percent > 0 ? '+' : '−'}${Math.abs(percent)}%`;
}

/**
 * What a change says about a subject with its verb: `Revenue is` makes `Revenue is up 17% on the 30
 * days before.`
 */
export function describeChange(subject: string, percent: number | null, days: number): string {
  const before = `the ${days} days before`;
  if (percent === null) return `${subject} new: nothing was sold in ${before}.`;
  if (percent === 0) return `${subject} level with ${before}.`;
  return `${subject} ${percent > 0 ? 'up' : 'down'} ${Math.abs(percent)}% on ${before}.`;
}

/** How long an order has waited. */
export function describeWait(placedAt: string, now: Date): string {
  const days = daysAgo(toDay(placedAt), now);
  if (days === 0) return 'Since today';
  return days === 1 ? 'Since yesterday' : `For ${days} days`;
}

/** What an order holds, in the words of its first item: `Fountain pen and 2 more`. */
export function describeItems([first, ...rest]: OrderItem[]): string {
  if (!first) return 'No items';
  const name = first.quantity > 1 ? `${first.quantity} × ${first.product}` : first.product;
  return rest.length > 0 ? `${name} and ${rest.length} more` : name;
}
