import { isHash, numberToHex, type Address, type EIP1193Provider, type Hex } from 'viem';
import { readWallet } from '../provider';

/** A transaction to send through the wallet. */
export interface TransactionRequest {
  to: Address;
  data: Hex;
  /** In wei. */
  value: bigint;
}

/** The account the wallet has selected matches `address`; never prompts. */
export async function accountMatches(
  provider: EIP1193Provider,
  address: Address,
): Promise<boolean> {
  const [selected] = await readWallet(() => provider.request({ method: 'eth_accounts' }));
  return selected !== undefined && selected.toLowerCase() === address.toLowerCase();
}

/**
 * Asks the wallet to send `request` from `from`, and returns the hash; throws when the wallet answers
 * with anything else.
 *
 * `chainId` is part of the request because the person can change the wallet's network between the
 * chain check and the prompt: a wallet refuses a transaction for another chain instead of sending
 * ether on the wrong one.
 */
export async function sendTransaction(
  provider: EIP1193Provider,
  { to, data, value }: TransactionRequest,
  { from, chainId }: { from: Address; chainId: number },
): Promise<Hex> {
  // Not a literal in `params`: viem's request type has no `chainId`.
  const transaction = {
    from,
    to,
    data,
    value: numberToHex(value),
    chainId: numberToHex(chainId),
  };
  const hash = await provider.request({ method: 'eth_sendTransaction', params: [transaction] });
  if (!isHash(hash)) throw new Error('The wallet did not answer with a transaction hash.');
  return hash;
}
