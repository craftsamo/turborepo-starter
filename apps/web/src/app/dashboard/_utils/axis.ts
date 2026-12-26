/** The most steps an axis has above zero. With more, their labels take the eye from the lines. */
const MAX_STEPS = 3;

/** Round steps from zero up to `max` or just over it, such as 0, 20,000 and 40,000 for 38,949. */
export function axisSteps(max: number): number[] {
  if (max <= 0) return [0];
  const magnitude = 10 ** Math.floor(Math.log10(max / MAX_STEPS));
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((s) => s * MAX_STEPS >= max)!;
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step);
}
