/** The periods the overview can speak of, in days. */
export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = 30;

/** Reads the period from a search parameter; anything but one of them is the default. */
export const parsePeriod = (days: string | string[] | undefined): Period =>
  PERIODS.find((period) => String(period) === days) ?? DEFAULT_PERIOD;
