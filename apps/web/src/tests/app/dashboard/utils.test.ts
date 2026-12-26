import {
  describeChange,
  describeItems,
  describeOrder,
  describeOrders,
  describeWait,
  formatChange,
  formatDay,
  groupByDay,
  percentChange,
  runUp,
} from '../../../app/dashboard/_utils';
import type { Order } from '../../../types/order';

const now = new Date('2026-06-30T00:30:00Z');

describe('changes', () => {
  it('are whole percent, or nothing without a value to compare with', () => {
    expect(percentChange(117, 100)).toBe(17);
    expect(percentChange(50, 200)).toBe(-75);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(5, 0)).toBeNull();
  });

  it.each([
    [17, '+17%', 'Revenue is up 17% on the 30 days before.'],
    [-4, '−4%', 'Revenue is down 4% on the 30 days before.'],
    [0, '0%', 'Revenue is level with the 30 days before.'],
  ])('of %i percent read as a figure and as a sentence', (percent, figure, sentence) => {
    expect(formatChange(percent)).toBe(figure);
    expect(describeChange('Revenue is', percent, 30)).toBe(sentence);
  });

  it('say so when there is nothing to compare with', () => {
    expect(describeChange('Orders are', null, 7)).toBe(
      'Orders are new: nothing was sold in the 7 days before.',
    );
  });
});

describe('orders', () => {
  it.each([
    [0, 'to-ship', undefined, 'No order is waiting to ship.'],
    [1, 'to-ship', undefined, '1 order is waiting to ship.'],
    [1200, 'to-ship', undefined, '1,200 orders are waiting to ship.'],
    [2, 'shipped', undefined, '2 orders have been shipped.'],
    [1, 'refunded', undefined, '1 order was refunded.'],
    [0, 'shipped', 'hana', 'No order matches “hana”.'],
    [3, 'shipped', 'hana', '3 orders match “hana”.'],
  ] as const)('are counted in a sentence: %i, %s, %s', (count, status, search, sentence) => {
    expect(describeOrders(count, status, search)).toBe(sentence);
  });

  it.each([
    ['2026-06-30T00:10:00Z', 'Hana Abe ordered today.', 'Since today'],
    ['2026-06-29T23:50:00Z', 'Hana Abe has waited a day.', 'Since yesterday'],
    ['2026-06-27T08:00:00Z', 'Hana Abe has waited 3 days.', 'For 3 days'],
  ])('placed at %s have waited since that day began', (placedAt, sentence, note) => {
    const order = { status: 'to-ship', customer: { name: 'Hana Abe' }, placedAt } as Order;

    expect(describeOrder(order, now)).toBe(sentence);
    expect(describeWait(placedAt, now)).toBe(note);
    expect(describeOrder({ ...order, status: 'shipped' }, now)).toBe('Shipped to Hana Abe.');
    expect(describeOrder({ ...order, status: 'refunded' }, now)).toBe('Refunded to Hana Abe.');
  });

  it('are named by their first item', () => {
    const item = (product: string, quantity = 1) => ({ product, quantity, price: 100 });

    expect(describeItems([])).toBe('No items');
    expect(describeItems([item('Fountain pen', 2)])).toBe('2 × Fountain pen');
    expect(describeItems([item('Desk tray'), item('Ink bottle', 3), item('Brass ruler')])).toBe(
      'Desk tray and 2 more',
    );
  });
});

describe('sales', () => {
  it('run up to each day', () => {
    const days = [
      { day: '2026-06-28', revenue: 0, orders: 0 },
      { day: '2026-06-29', revenue: 3000, orders: 1 },
      { day: '2026-06-30', revenue: 5000, orders: 3 },
    ];

    expect(runUp(days, 'revenue')).toEqual([0, 3000, 8000]);
    expect(runUp(days, 'orders')).toEqual([0, 1, 4]);
    expect(runUp(days, 'average')).toEqual([0, 3000, 2000]);
  });
});

describe('days', () => {
  it('are named by how close they are', () => {
    expect(formatDay('2026-06-30', now)).toBe('Today');
    expect(formatDay('2026-06-29', now)).toBe('Yesterday');
    expect(formatDay('2026-06-28', now)).toBe('Sunday, Jun 28');
  });

  it('hold the orders placed on them, in the order given', () => {
    const order = (id: number, placedAt: string) => ({ id, placedAt }) as Order;

    const days = groupByDay([
      order(3, '2026-06-30T00:10:00Z'),
      order(2, '2026-06-29T23:50:00Z'),
      order(1, '2026-06-29T08:00:00Z'),
    ]);

    expect(days.map(({ day, orders }) => [day, orders.map(({ id }) => id)])).toEqual([
      ['2026-06-30', [3]],
      ['2026-06-29', [2, 1]],
    ]);
  });
});
