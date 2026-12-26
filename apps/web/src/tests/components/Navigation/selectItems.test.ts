import { findCurrent, MAX_TABS, pickTabs } from '../../../components/Navigation/selectItems';
import type { NavItem } from '../../../components/Navigation';

const item = (href: string, extra: Partial<NavItem> = {}): NavItem => ({
  label: href,
  href,
  icon: null,
  ...extra,
});

const hrefs = (items: NavItem[]) => items.map(({ href }) => href);

describe('pickTabs', () => {
  it('has the items marked primary, in their order', () => {
    const items = [item('/a'), item('/b', { primary: true }), item('/c', { primary: true })];

    expect(hrefs(pickTabs(items))).toEqual(['/b', '/c']);
  });

  it('has the first ones when none is marked, and never more than fit', () => {
    const items = ['/a', '/b', '/c', '/d', '/e', '/f'].map((href) => item(href));
    const marked = items.map((each) => ({ ...each, primary: true }));

    expect(hrefs(pickTabs(items))).toEqual(['/a', '/b', '/c', '/d']);
    expect(pickTabs(marked)).toHaveLength(MAX_TABS);
    expect(hrefs(pickTabs(items.slice(0, 2)))).toEqual(['/a', '/b']);
  });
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
