import { axisSteps } from '../../../app/dashboard/_utils';

describe('the steps of an axis', () => {
  it.each([
    [0, [0]],
    [299, [0, 100, 200, 300]],
    [13_019, [0, 5000, 10_000, 15_000]],
    [3_892_700, [0, 2_000_000, 4_000_000]],
  ])('are round and end just over %i', (max, steps) => {
    expect(axisSteps(max)).toEqual(steps);
  });
});
