import {
  createWalletClient,
  custom,
  getAddress,
  withTimeout,
  type Address,
  type EIP1193Provider,
} from 'viem';

/** EIP-1193 code of a request the user declined. */
const USER_REJECTED_REQUEST = 4001;

/** How long a wallet gets to answer a read, in milliseconds. */
const READ_TIMEOUT_MS = 10_000;

/**
 * Runs a read, which never prompts the person, and rejects when the wallet leaves it open: after an
 * extension was reloaded or an app suspended, a request may never settle.
 */
export const readWallet = <T>(read: () => Promise<T>): Promise<T> =>
  withTimeout(read, {
    timeout: READ_TIMEOUT_MS,
    errorInstance: new Error('The wallet did not answer.'),
  });

/** Asks the wallet for its accounts, prompting the user; the first, checksummed. */
export async function requestAccount(provider: EIP1193Provider): Promise<Address | undefined> {
  const [account] = await createWalletClient({ transport: custom(provider) }).requestAddresses();
  return account ? getAddress(account) : undefined;
}

/**
 * The first account the wallet already shares with this site, checksummed.
 * Never prompts; `undefined` when there is none or the wallet fails.
 */
export async function currentAccount(provider: EIP1193Provider): Promise<Address | undefined> {
  try {
    const [account] = await provider.request({ method: 'eth_accounts' });
    return account ? getAddress(account) : undefined;
  } catch {
    return undefined;
  }
}

/** Takes back the account permission this site was given, where the wallet can; errors are ignored. */
export async function revokePermissions(provider: EIP1193Provider): Promise<void> {
  try {
    await provider.request({ method: 'wallet_revokePermissions', params: [{ eth_accounts: {} }] });
  } catch {
    // Phantom and mobile wallets do not support it; the page forgets the connection itself.
  }
}

const hasRejectionCode = (error: unknown) =>
  typeof error === 'object' &&
  error !== null &&
  (error as { code?: unknown }).code === USER_REJECTED_REQUEST;

/** Whether `error`, or the error it wraps, is the user declining the request. */
export const isUserRejection = (error: unknown) =>
  hasRejectionCode(error) ||
  hasRejectionCode((error as { cause?: unknown } | null | undefined)?.cause);
