import type { EIP1193Provider } from 'viem';
import { sepolia } from 'viem/chains';
import {
  accountMatches,
  sendTransaction,
  type TransactionRequest,
} from '@/components/Wallet/transaction/send';
import { ALICE, BOB, SEPOLIA_HEX } from '../../../helpers/fixtures';

const CONTRACT = '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14';
const SENT = `0x${'cd'.repeat(32)}`;
/** How long a read is waited for. */
const READ_TIMEOUT_MS = 10_000;

const wallet = (answer: unknown) => {
  const request = vi.fn().mockResolvedValue(answer);
  return { request, provider: { request } as unknown as EIP1193Provider };
};

describe('accountMatches', () => {
  it('asks only for the accounts already shared, and ignores letter case', async () => {
    const { request, provider } = wallet([ALICE.toLowerCase()]);

    await expect(accountMatches(provider, ALICE)).resolves.toBe(true);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({ method: 'eth_accounts' });
  });

  it('does not match another account, or a wallet that shares none', async () => {
    await expect(accountMatches(wallet([BOB]).provider, ALICE)).resolves.toBe(false);
    await expect(accountMatches(wallet([]).provider, ALICE)).resolves.toBe(false);
  });

  it('gives up on a wallet that does not answer', async () => {
    vi.useFakeTimers();
    const silent = {
      request: vi.fn(() => new Promise(() => {})),
    } as unknown as EIP1193Provider;
    const failed = expect(accountMatches(silent, ALICE)).rejects.toThrow(
      'The wallet did not answer.',
    );

    vi.advanceTimersByTime(READ_TIMEOUT_MS);

    await failed;
    vi.useRealTimers();
  });
});

describe('sendTransaction', () => {
  const from = { from: ALICE, chainId: sepolia.id } as const;

  it.each<[bigint, string]>([
    [0n, '0x0'],
    [1_000_000_000_000_000n, '0x38d7ea4c68000'],
  ])('sends %s wei for the given chain, and returns the hash', async (value, hex) => {
    const { request, provider } = wallet(SENT);
    const transaction: TransactionRequest = { to: CONTRACT, data: '0xd0e30db0', value };

    await expect(sendTransaction(provider, transaction, from)).resolves.toBe(SENT);
    expect(request).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledWith({
      method: 'eth_sendTransaction',
      params: [{ from: ALICE, to: CONTRACT, data: '0xd0e30db0', value: hex, chainId: SEPOLIA_HEX }],
    });
  });

  it.each([null, undefined, '0x', '0x1234', `${SENT}00`, { hash: SENT }])(
    'throws when the answer is %o, not a hash',
    async (answer) => {
      const { provider } = wallet(answer);

      await expect(
        sendTransaction(provider, { to: BOB, data: '0x', value: 1n }, from),
      ).rejects.toThrow('The wallet did not answer with a transaction hash.');
    },
  );

  it('throws what the wallet throws', async () => {
    const error = new Error('declined');
    const provider = {
      request: vi.fn().mockRejectedValue(error),
    } as unknown as EIP1193Provider;

    await expect(sendTransaction(provider, { to: BOB, data: '0x', value: 1n }, from)).rejects.toBe(
      error,
    );
  });
});
