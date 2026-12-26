import {
  numberToHex,
  type AddEthereumChainParameter,
  type Chain,
  type EIP1193Provider,
} from 'viem';
import { isUserRejection, readWallet } from '../provider';

/** EIP-3326 code of a chain the wallet does not know. */
const UNRECOGNIZED_CHAIN = 4902;

/** How long to wait between two asks for the chain after a switch. */
const SWITCH_POLL_INTERVAL_MS = 100;

/** How long a wallet gets to report the chain it has switched to. */
const SWITCH_SETTLE_TIMEOUT_MS = 2_000;

/** How the wallet answered the request to be on a chain. */
export type ChainResult = 'ok' | 'rejected' | 'unsupported' | 'failed';

const codeOf = (error: unknown) => (error as { code?: unknown } | null | undefined)?.code;

/**
 * Whether `error` says the wallet does not know the chain. Wallets wrap it, and MetaMask Mobile
 * nests it in `data.originalError`: https://github.com/MetaMask/metamask-mobile/issues/2944
 */
const isUnrecognizedChain = (error: unknown) => {
  const { cause, data } = (error ?? {}) as {
    cause?: unknown;
    data?: { originalError?: unknown } | null;
  };
  return [error, cause, data?.originalError].some(
    (candidate) => codeOf(candidate) === UNRECOGNIZED_CHAIN,
  );
};

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Whether the wallet is on the chain now; rejects when it cannot say. */
export async function isOnChain(provider: EIP1193Provider, chainId: number): Promise<boolean> {
  const current = await readWallet(() => provider.request({ method: 'eth_chainId' }));
  return Number(current) === chainId;
}

/** `isOnChain` once a switch resolved: some wallets report the new chain only a moment later. */
async function reachesChain(provider: EIP1193Provider, chainId: number): Promise<boolean> {
  const deadline = Date.now() + SWITCH_SETTLE_TIMEOUT_MS;
  for (;;) {
    if (await isOnChain(provider, chainId)) return true;
    if (Date.now() >= deadline) return false;
    await sleep(SWITCH_POLL_INTERVAL_MS);
  }
}

const switchChain = (provider: EIP1193Provider, chainId: number) =>
  provider.request({
    method: 'wallet_switchEthereumChain',
    params: [{ chainId: numberToHex(chainId) }],
  });

/** What EIP-3085 needs to add `chain`, taken from its public definition. */
const addChainParameter = ({
  id,
  name,
  nativeCurrency,
  rpcUrls,
  blockExplorers,
}: Chain): AddEthereumChainParameter => ({
  chainId: numberToHex(id),
  chainName: name,
  nativeCurrency,
  rpcUrls: rpcUrls.default.http,
  ...(blockExplorers && { blockExplorerUrls: [blockExplorers.default.url] }),
});

async function addChain(
  provider: EIP1193Provider,
  chain: Chain,
): Promise<Exclude<ChainResult, 'failed'>> {
  try {
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [addChainParameter(chain)],
    });
    return 'ok';
  } catch (error) {
    return isUserRejection(error) ? 'rejected' : 'unsupported';
  }
}

/**
 * Makes the wallet point at `chain`, asking the person to switch when it does not, and to add the
 * chain first when the wallet does not know it. The wallet is given the default RPC URLs of
 * `chain`, so they must be public ones. Never throws.
 */
export async function ensureChain(
  provider: EIP1193Provider,
  chain: Chain,
  /** Called once, just before the first prompt the person sees. */
  onSwitchRequested?: () => void,
): Promise<ChainResult> {
  try {
    if (await isOnChain(provider, chain.id)) return 'ok';
    onSwitchRequested?.();
    try {
      await switchChain(provider, chain.id);
    } catch (error) {
      if (!isUnrecognizedChain(error)) throw error;
      const added = await addChain(provider, chain);
      if (added !== 'ok') return added;
      // EIP-3085 does not make a wallet switch to the chain it has just added.
      if (await isOnChain(provider, chain.id)) return 'ok';
      await switchChain(provider, chain.id);
    }
    return (await reachesChain(provider, chain.id)) ? 'ok' : 'failed';
  } catch (error) {
    if (isUserRejection(error)) return 'rejected';
    return isUnrecognizedChain(error) ? 'unsupported' : 'failed';
  }
}
