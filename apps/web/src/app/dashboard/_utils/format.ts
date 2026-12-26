import { groupBy } from '@/lib/groupBy';
import type { Order } from '@/types/order';

/** Days begin and end in this time zone, wherever the reader and the server are. */
const TIME_ZONE = 'UTC';
const LOCALE = 'en-US';
const CURRENCY = 'USD';
const DAY_MS = 24 * 60 * 60 * 1000;

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });
const roundMoney = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  maximumFractionDigits: 0,
});
const compactMoney = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: CURRENCY,
  notation: 'compact',
  maximumFractionDigits: 1,
});
const count = new Intl.NumberFormat(LOCALE);
// Swedish writes dates as YYYY-MM-DD.
const isoDay = new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE });
// A day that is written as such has no time zone left. JavaScript reads it in UTC, so it is
// formatted there, whatever TIME_ZONE is.
const weekday = new Intl.DateTimeFormat(LOCALE, {
  weekday: 'long',
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});
const shortDay = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

/** An exact amount in cents, such as `$129.00`. */
export const formatMoney = (cents: number) => money.format(cents / 100);

/** A large amount in cents without its cents, such as `$38,949`. */
export const formatRoundMoney = (cents: number) => roundMoney.format(cents / 100);

/** A round amount in cents in as few letters as possible, such as `$20K`. */
export const formatCompactMoney = (cents: number) => compactMoney.format(cents / 100);

export const formatCount = (value: number) => count.format(value);

/** The day a moment falls on, as `YYYY-MM-DD`. */
export const toDay = (moment: Date | string) => isoDay.format(new Date(moment));

/** How many days ago a day was: 0 for today. */
export const daysAgo = (day: string, now: Date) =>
  (Date.parse(toDay(now)) - Date.parse(day)) / DAY_MS;

/** A day without its year, such as `Jun 12`. */
export const formatShortDay = (day: string) => shortDay.format(new Date(day));

/** A day with its weekday, such as `Friday, Jun 12`. */
export const formatWeekday = (day: string) => weekday.format(new Date(day));

/** `Today`, `Yesterday`, or the weekday and the date. */
export function formatDay(day: string, now: Date): string {
  const ago = daysAgo(day, now);
  if (ago === 0) return 'Today';
  return ago === 1 ? 'Yesterday' : formatWeekday(day);
}

/** Splits orders that are sorted by time into the days they were placed on. */
export function groupByDay(orders: Order[]): { day: string; orders: Order[] }[] {
  const days = groupBy(orders, (order) => toDay(order.placedAt));
  return Array.from(days, ([day, placed]) => ({ day, orders: placed }));
}
