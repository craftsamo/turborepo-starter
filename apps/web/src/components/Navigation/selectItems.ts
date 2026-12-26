import type { NavItem } from './types';

/** The page a link leads to, without what it asks of it: its query and its hash. */
const toPath = (href: string) => href.replace(/[?#].*/, '');

const isOwn = (path: string, page: string) =>
  page === path || (path !== '/' && page.startsWith(`${path}/`));

/**
 * The item a page belongs to: its own, else the closest one above it.
 */
export const findCurrent = (items: NavItem[], page: string): NavItem | undefined =>
  items
    .filter(({ external, href }) => !external && isOwn(toPath(href), toPath(page)))
    .toSorted((a, b) => toPath(b.href).length - toPath(a.href).length)[0];
