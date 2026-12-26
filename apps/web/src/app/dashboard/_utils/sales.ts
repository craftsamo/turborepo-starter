import type { SalesDay } from '@/types/order';
import { formatCompactMoney, formatCount, formatMoney, formatRoundMoney } from './format';

/**
 * What can be asked of the sales, each with the subject and the verb of a sentence
 * about it and the way its figures and the steps of an axis are written.
 */
export const METRICS = {
  revenue: {
    label: 'Revenue',
    subject: 'Revenue is',
    format: formatRoundMoney,
    formatStep: formatCompactMoney,
  },
  orders: {
    label: 'Orders',
    subject: 'Orders are',
    format: formatCount,
    formatStep: formatCount,
  },
  average: {
    label: 'Average order',
    subject: 'The average order is',
    format: formatMoney,
    formatStep: formatCompactMoney,
  },
} as const;

export type Metric = keyof typeof METRICS;

/** What a metric came to from the first of the days up to each of them; the last is the total. */
export function runUp(days: SalesDay[], metric: Metric): number[] {
  let revenue = 0;
  let orders = 0;
  return days.map((day) => {
    revenue += day.revenue;
    orders += day.orders;
    return { revenue, orders, average: revenue / (orders || 1) }[metric];
  });
}
