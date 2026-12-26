import 'server-only';
import { createPublicClient, http } from 'viem';
import type { Chain, HttpTransport, PublicClient } from 'viem';
import { appChain } from '@/config/chain';

let rpcClient: PublicClient<HttpTransport, Chain> | undefined;

/**
 * The process's public client, created on first use. Without `WEB_RPC_URL`, viem uses the chain's
 * own public node, which is rate limited and fit only for trying things out. The URL is read on
 * first use, not at build time.
 */
export function getRpcClient(): PublicClient<HttpTransport, Chain> {
  rpcClient ??= createPublicClient({
    chain: appChain,
    transport: http(process.env.WEB_RPC_URL?.trim() || undefined),
  });
  return rpcClient;
}
