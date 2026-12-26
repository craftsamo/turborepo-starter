import 'server-only';
import type { Order, OrderItem, OrderStatus } from '@/types/order';

/**
 * Stands in for a database of orders. The orders are the same on every run and
 * end at a fixed moment, so a page or a screenshot changes only when the code
 * does.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const SAMPLE_DAYS = 180;
const FIRST_ORDER_ID = 1001;

/** The moment the sample ends at, which stands in for the current time. */
export const SAMPLE_NOW = new Date('2026-06-30T18:30:00Z');

const PRODUCTS = [
  { product: 'Letter paper', price: 1600 },
  { product: 'Field notebook', price: 1400 },
  { product: 'Pencil set', price: 1800 },
  { product: 'Ink bottle', price: 2200 },
  { product: 'Brass ruler', price: 2400 },
  { product: 'Desk tray', price: 4800 },
  { product: 'Fountain pen', price: 8900 },
  { product: 'Leather folder', price: 12500 },
] as const;

const GIVEN_NAMES = ['Aiko', 'Bruno', 'Chloe', 'Dmitri', 'Elena', 'Farid', 'Hana', 'Ines'] as const;
const FAMILY_NAMES = ['Abe', 'Costa', 'Dubois', 'Haddad', 'Ivanova', 'Lindgren', 'Moreau'] as const;

/** Chance that an order placed this many days ago still waits to be shipped. */
const WAITING_BY_AGE = [0.95, 0.8, 0.5, 0.25, 0.1];
const REFUND_CHANCE = 0.03;

type Random = () => number;

/** Mulberry32: a small generator whose numbers follow from its seed alone. */
function createRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

function pick<T>(random: Random, values: readonly T[]): T {
  return values[Math.floor(random() * values.length)]!;
}

function createItems(random: Random): OrderItem[] {
  const items = new Map<string, OrderItem>();
  const lines = 1 + Math.floor(random() * 3);
  for (let line = 0; line < lines; line++) {
    const { product, price } = pick(random, PRODUCTS);
    items.set(product, { product, price, quantity: 1 + Math.floor(random() ** 2 * 3) });
  }
  return [...items.values()];
}

function createStatus(random: Random, age: number): OrderStatus {
  if (random() < (WAITING_BY_AGE[age] ?? 0)) return 'to-ship';
  return random() < REFUND_CHANCE ? 'refunded' : 'shipped';
}

/** When the orders of one day were placed: more as the store grows, fewer at the weekend. */
function createMoments(random: Random, age: number): number[] {
  const midnight = Math.floor(SAMPLE_NOW.getTime() / DAY_MS) * DAY_MS - age * DAY_MS;
  const growth = 1 + (SAMPLE_DAYS - age) / SAMPLE_DAYS;
  const weekend = [0, 6].includes(new Date(midnight).getUTCDay()) ? 0.6 : 1;
  const count = Math.round((4 + random() * 4) * growth * weekend);
  return Array.from({ length: count }, () => midnight + (0.3 + random() * 0.6) * DAY_MS)
    .filter((moment) => moment <= SAMPLE_NOW.getTime())
    .sort((a, b) => a - b);
}

/** The sample orders, newest first. */
export function createSampleOrders(): Order[] {
  const random = createRandom(42);
  const orders: Order[] = [];
  for (let age = SAMPLE_DAYS - 1; age >= 0; age--) {
    for (const moment of createMoments(random, age)) {
      const given = pick(random, GIVEN_NAMES);
      const family = pick(random, FAMILY_NAMES);
      const items = createItems(random);
      orders.push({
        id: FIRST_ORDER_ID + orders.length,
        customer: {
          name: `${given} ${family}`,
          email: `${given}.${family}@example.com`.toLowerCase(),
        },
        status: createStatus(random, age),
        placedAt: new Date(moment).toISOString(),
        items,
        total: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
      });
    }
  }
  return orders.reverse();
}
