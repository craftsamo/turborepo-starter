import type { NavItem } from './types';

/** The most tabs a phone has. With their labels, more do not fit. */
export const MAX_TABS = 4;

/** The tabs of a phone: the items marked `primary`, or the first ones when none is. */
export function pickTabs(items: NavItem[]): NavItem[] {
  const primary = items.filter((item) => item.primary);
  return (primary.length > 0 ? primary : items).slice(0, MAX_TABS);
}

/** The page a link leads to, without what it asks of it: its query and its hash. */
const toPath = (href: string) => href.replace(/[?#].*/, '');

const isOwn = (path: string, page: string) =>
  page === path || (path !== '/' && page.startsWith(`${path}/`));

/**
 * The item a page belongs to: its own, else the closest one above it. A bar asks
 * with its tabs and the menu with every item, so a page without a tab can have
 * the tab of its parent and a row of its own.
 */
export const findCurrent = (items: NavItem[], page: string): NavItem | undefined =>
  items
    .filter(({ external, href }) => !external && isOwn(toPath(href), toPath(page)))
    .toSorted((a, b) => toPath(b.href).length - toPath(a.href).length)[0];
