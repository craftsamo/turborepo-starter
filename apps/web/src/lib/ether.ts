import { formatEther } from 'viem';

/** The most decimals of ether shown. */
const DECIMALS = 6;
/** Stands for a positive amount too small to show in `DECIMALS`. */
const BELOW_SMALLEST = `<${(10 ** -DECIMALS).toFixed(DECIMALS)}`;

/**
 * `wei` as ether with at most six decimals. The rest is cut, not rounded, so it never shows more
 * than there is.
 */
export function formatEth(wei: bigint): string {
  const [whole, fraction = ''] = formatEther(wei).split('.');
  const shown = fraction.slice(0, DECIMALS).replace(/0+$/, '');
  if (shown) return `${whole}.${shown}`;
  return whole === '0' && wei > 0n ? BELOW_SMALLEST : whole;
}
