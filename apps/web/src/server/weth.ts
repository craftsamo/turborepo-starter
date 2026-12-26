import 'server-only';
import type { Address } from 'viem';
import { WETH_ADDRESS, wethAbi } from '@/contracts/weth';
import { getRpcClient } from '@/server/rpc';
import type { WethBalances } from '@/types/weth';

/** Reads the ETH and WETH balances of `address`. Throws when a read fails. */
export async function readWethBalances(address: Address): Promise<WethBalances> {
  const client = getRpcClient();
  const [eth, weth] = await Promise.all([
    client.getBalance({ address }),
    client.readContract({
      address: WETH_ADDRESS,
      abi: wethAbi,
      functionName: 'balanceOf',
      args: [address],
    }),
  ]);
  return { eth, weth };
}
