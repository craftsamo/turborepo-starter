import type { Abi, Address } from 'viem';

/** Wrapped Ether on Sepolia. It changes together with `appChain`. */
export const WETH_ADDRESS: Address = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';

/**
 * Only the calls the app makes. A real contract's ABI is copied from the repository that builds it.
 */
export const wethAbi = [
  {
    type: 'function',
    name: 'balanceOf',
    stateMutability: 'view',
    inputs: [{ name: 'owner', type: 'address' }],
    outputs: [{ name: '', type: 'uint256' }],
  },
  {
    type: 'function',
    name: 'deposit',
    stateMutability: 'payable',
    inputs: [],
    outputs: [],
  },
] as const satisfies Abi;
