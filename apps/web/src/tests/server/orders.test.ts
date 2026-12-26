import { cookies } from 'next/headers';
import { CHANGES_COOKIE } from '../../server/changes';
import {
  countOrders,
  findOrders,
  getNow,
  getOrder,
  getSales,
  saveOrderStatus,
} from '../../server/orders';
import { createSampleOrders } from '../../server/orders/sample';
import type { SalesDay } from '../../types/order';

describe('sample orders', () => {
  it('are the same on every run', () => {
    expect(createSampleOrders()).toEqual(createSampleOrders());
  });

  it('run from newest to oldest, with an id for each, and end at the store clock', () => {
    const orders = createSampleOrders();
    const moments = orders.map((order) => Date.parse(order.placedAt));

    expect(moments).toEqual([...moments].sort((a, b) => b - a));
    expect(new Set(orders.map((order) => order.id)).size).toBe(orders.length);
    expect(moments[0]).toBeLessThanOrEqual(getNow().getTime());
  });

  it('total what their items cost', () => {
    for (const order of createSampleOrders()) {
      const sum = order.items.reduce((total, item) => total + item.price * item.quantity, 0);
      expect(order.total).toBe(sum);
    }
  });
});

describe('order queries', () => {
  it('find no more orders than asked for, from the newest on or from the oldest', async () => {
    const orders = createSampleOrders();

    expect(await findOrders({ limit: 5 })).toEqual(orders.slice(0, 5));
    expect(await findOrders({ limit: 5, oldestFirst: true })).toEqual(orders.reverse().slice(0, 5));
  });

  it('count each status, and all orders without one', async () => {
    const [all, toShip, shipped, refunded] = await Promise.all([
      countOrders(),
      countOrders({ status: 'to-ship' }),
      countOrders({ status: 'shipped' }),
      countOrders({ status: 'refunded' }),
    ]);

    expect(toShip).toBeGreaterThan(0);
    expect(refunded).toBeGreaterThan(0);
    expect(toShip + shipped + refunded).toBe(all);
  });

  it('look for every word in the number, the customer and the items', async () => {
    const found = await findOrders({ search: ' HANA  pen', limit: 500 });

    expect(found.length).toBeGreaterThan(0);
    for (const { customer, items } of found) {
      expect(customer.name).toMatch(/hana/i);
      expect(items.map(({ product }) => product).join()).toMatch(/pen/i);
    }
    const [newest] = await findOrders({ limit: 1 });
    expect(await findOrders({ search: String(newest!.id), limit: 5 })).toEqual([newest]);
  });

  it('give the sales of each day, on both last days up to the same time', async () => {
    const sold = createSampleOrders().filter(({ status }) => status !== 'refunded');
    const count = (from: string, to: string) =>
      sold.filter(({ placedAt }) => placedAt >= from && placedAt <= to).length;
    const sum = (days: SalesDay[]) => days.reduce((total, { orders }) => total + orders, 0);

    const { current, previous } = await getSales(3);

    expect(current.map(({ day }) => day)).toEqual(['2026-06-28', '2026-06-29', '2026-06-30']);
    expect(previous.map(({ day }) => day)).toEqual(['2026-06-25', '2026-06-26', '2026-06-27']);
    expect(sum(current)).toBe(count('2026-06-28T00:00', '2026-06-30T18:30'));
    expect(sum(previous)).toBe(count('2026-06-25T00:00', '2026-06-27T18:30'));
  });
});

describe('the status of an order', () => {
  beforeEach(async () => {
    (await cookies()).delete(CHANGES_COOKIE);
  });

  it('is changed for every query, and can be changed back', async () => {
    const [order] = await findOrders({ status: 'to-ship', limit: 1 });
    const before = await countOrders({ status: 'to-ship' });

    await saveOrderStatus(order!.id, 'shipped');

    expect(await getOrder(order!.id)).toEqual({ ...order, status: 'shipped' });
    expect(await countOrders({ status: 'to-ship' })).toBe(before - 1);

    await saveOrderStatus(order!.id, 'to-ship');

    expect(await countOrders({ status: 'to-ship' })).toBe(before);
  });
});
