import 'server-only';
import { cookies } from 'next/headers';
import { ORDER_STATUSES, type OrderStatus } from '@/types/order';
import type { Store } from '@/types/store';

type StatusChange = [id: number, status: OrderStatus];

/**
 * Stands in for writing to a database. What a visitor changes is kept in a cookie of
 * theirs and laid over the sample, so everyone has the sample to themselves.
 */
interface Changes {
  store?: Store;
  /** Each changed order with its new status, the latest change last. */
  statuses: StatusChange[];
}

export const CHANGES_COOKIE = 'dashboard-changes';
/** Keeps the cookie within the 4 KB a browser takes, whatever the script of the store's name. */
const MAX_STATUSES = 50;

const isStore = (value: unknown): value is Store => {
  const { name, message } = (value ?? {}) as Partial<Store>;
  return typeof name === 'string' && typeof message === 'string';
};

const isStatusChange = (value: unknown): value is StatusChange =>
  Array.isArray(value) && typeof value[0] === 'number' && ORDER_STATUSES.includes(value[1]);

/** Reads the changes. A visitor can write anything into a cookie, so what does not fit is left out. */
export async function readChanges(): Promise<Changes> {
  const cookie = (await cookies()).get(CHANGES_COOKIE)?.value;
  try {
    const { store, statuses } = JSON.parse(cookie ?? '{}') as Partial<Changes>;
    return {
      store: isStore(store) ? store : undefined,
      statuses: Array.isArray(statuses) ? statuses.filter(isStatusChange) : [],
    };
  } catch {
    return { statuses: [] };
  }
}

/** Writes some of the changes. Only a Server Function may, since it sets a cookie. */
export async function writeChanges(changes: Partial<Changes>): Promise<void> {
  const { store, statuses } = { ...(await readChanges()), ...changes };
  const value = JSON.stringify({ store, statuses: statuses.slice(-MAX_STATUSES) });
  (await cookies()).set(CHANGES_COOKIE, value, { httpOnly: true, sameSite: 'lax' });
}
