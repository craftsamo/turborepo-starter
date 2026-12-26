import { groupBy } from '../../lib/groupBy';

describe('groupBy', () => {
  it('keeps the order of the groups and of the items in them, also of those without a key', () => {
    const items = [
      { id: 1, group: 'Sales' },
      { id: 2 },
      { id: 3, group: 'Sales' },
      { id: 4, group: 'Store' },
      { id: 5 },
    ];

    const groups = groupBy(items, ({ group }) => group);

    expect(Array.from(groups, ([key, found]) => [key, found.map(({ id }) => id)])).toEqual([
      ['Sales', [1, 3]],
      [undefined, [2, 5]],
      ['Store', [4]],
    ]);
  });
});
