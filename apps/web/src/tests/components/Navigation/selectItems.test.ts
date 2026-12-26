import { findCurrent } from '../../../components/Navigation/selectItems';
import type { NavItem } from '../../../components/Navigation';

const item = (href: string, extra: Partial<NavItem> = {}): NavItem => ({
  label: href,
  href,
  icon: null,
  ...extra,
});

describe('findCurrent', () => {
  const home = item('/');
  const showcase = item('/showcase');
  const streaming = item('/showcase/streaming');
  const github = item('https://github.com', { external: true });
  const items = [home, showcase, streaming, github];

  it.each([
    ['its own item', '/showcase/streaming', streaming],
    ['the closest one above it', '/showcase/streaming/deep', streaming],
    ['the parent when it has none', '/showcase/other', showcase],
    ['home only on the home page', '/', home],
  ])('is %s', (_, path, expected) => {
    expect(findCurrent(items, path)).toBe(expected);
  });

  it('is none on a page under no item, however alike the paths are', () => {
    expect(findCurrent(items, '/elsewhere')).toBeUndefined();
    expect(findCurrent(items, '/showcases')).toBeUndefined();
  });

  it('goes by the page, whatever an item asks of it', () => {
    const orders = item('/orders?status=open&sort=newest');
    const order = item('/orders/new');

    expect(findCurrent([orders, order], '/orders')).toBe(orders);
    // A pressed tab is asked for with all of its href.
    expect(findCurrent([orders, order], orders.href)).toBe(orders);
    expect(findCurrent([orders, order], '/orders/new')).toBe(order);
  });

  it('is the parent among tabs that lack the item itself', () => {
    expect(findCurrent([home, showcase], '/showcase/streaming')).toBe(showcase);
  });
});
