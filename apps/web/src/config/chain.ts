import type { Address, Chain, Hex } from 'viem';
import { sepolia } from 'viem/chains';

/**
 * The chain the app reads from and sends to. `WEB_RPC_URL`, when set, must be a node of this same
 * chain.
 */
export const appChain: Chain = sepolia;

function explorerUrl(chain: Chain, path: string): string | undefined {
  const base = chain.blockExplorers?.default.url;
  return base ? `${base.replace(/\/+$/, '')}/${path}` : undefined;
}

/** The explorer page of a transaction, or `undefined` when the chain names no explorer. */
export const explorerTxUrl = (hash: Hex, chain: Chain = appChain): string | undefined =>
  explorerUrl(chain, `tx/${hash}`);

/** The explorer page of an address, or `undefined` when the chain names no explorer. */
export const explorerAddressUrl = (address: Address, chain: Chain = appChain): string | undefined =>
  explorerUrl(chain, `address/${address}`);
