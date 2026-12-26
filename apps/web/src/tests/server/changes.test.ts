import { cookies } from 'next/headers';
import { CHANGES_COOKIE, readChanges, writeChanges } from '../../server/changes';
import { getStore, saveStore } from '../../server/store';
import { STORE_LIMITS } from '../../types/store';

const setCookie = async (value: string) => (await cookies()).set(CHANGES_COOKIE, value);

beforeEach(async () => {
  (await cookies()).delete(CHANGES_COOKIE);
});

describe('changes', () => {
  it.each(['not JSON', 'null', '{"statuses":5,"store":"mine"}'])(
    'are none when the cookie says %s',
    async (value) => {
      await setCookie(value);

      expect(await readChanges()).toEqual({ statuses: [] });
    },
  );

  it('leave out what does not fit', async () => {
    const statuses = [7, [2384, 'lost'], ['2384', 'shipped'], [2384, 'shipped']];
    await setCookie(JSON.stringify({ store: { name: 'Mine' }, statuses }));

    expect(await readChanges()).toEqual({ statuses: [[2384, 'shipped']] });
  });

  it('stay within what a browser takes, without the oldest ones', async () => {
    // These take the most room: a cookie writes each with nine characters.
    const store = {
      name: '余'.repeat(STORE_LIMITS.name),
      message: '白'.repeat(STORE_LIMITS.message),
    };
    const ids = Array.from({ length: 500 }, (_, index) => 1001 + index);

    await writeChanges({ store, statuses: ids.map((id) => [id, 'to-ship']) });

    const { value } = (await cookies()).get(CHANGES_COOKIE)!;
    expect(`${CHANGES_COOKIE}=${encodeURIComponent(value)}`.length).toBeLessThan(4096);
    const { statuses } = await readChanges();
    expect(statuses.at(-1)).toEqual([1500, 'to-ship']);
  });
});

describe('the store', () => {
  it('is the one of the sample until it is saved, beside what else was changed', async () => {
    expect((await getStore()).name).toBe('Marginalia');
    await writeChanges({ statuses: [[2384, 'shipped']] });
    const store = { name: 'Paper Boat', message: 'See you at the harbour.' };

    await saveStore(store);

    expect(await getStore()).toEqual(store);
    expect((await readChanges()).statuses).toEqual([[2384, 'shipped']]);
  });
});
