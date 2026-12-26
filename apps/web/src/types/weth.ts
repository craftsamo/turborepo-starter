/** An address's balances, in wei. */
export interface WethBalances {
  eth: bigint;
  weth: bigint;
}

/** What the balances endpoint answers: wei as decimal strings, because JSON has no bigint. */
export interface WethBalancesResponse {
  eth: string;
  weth: string;
}
