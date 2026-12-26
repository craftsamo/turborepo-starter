import type { Address } from 'viem';

/** Characters kept at the start (with `0x`) and at the end of a shortened address. */
const SHORT_HEAD = 6;
const SHORT_TAIL = 4;

/** `0xf39F…2266`: the start and the end of an address. */
export const shortenAddress = (address: Address) =>
  `${address.slice(0, SHORT_HEAD)}…${address.slice(-SHORT_TAIL)}`;
