import type { EIP1193Provider } from 'viem';
import { sepolia } from 'viem/chains';
import { waitForReceipt } from '@/components/Wallet/transaction/receipt';
import { HASH, SEPOLIA_HEX } from '../../../helpers/fixtures';

const INTERVAL_MS = 4_000;
const TIMEOUT_MS = 600_000;
/** How long a read is waited for. */
const READ_TIMEOUT_MS = 10_000;

const SENT = { hash: HASH, chainId: sepolia.id };

/** `'never'` leaves the request open. */
type Answer = { status?: string } | string | null | Error | 'never';

const reply = (answer: Answer) => {
  if (answer === 'never') return new Promise(() => {});
  return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
};

/**
 * A provider whose `eth_getTransactionReceipt` answers `answers` in turn, then repeats the last,
 * and whose `eth_chainId` answers `chain`.
 */
const walletOn = (chain: Answer, ...answers: Answer[]) => {
  let index = 0;
  const request = vi.fn(({ method }: { method: string; params?: unknown }) => {
    if (method === 'eth_chainId') return reply(chain);
    if (method !== 'eth_getTransactionReceipt') return reply(new Error(`Unexpected ${method}`));
    return reply(answers[Math.min(index++, answers.length - 1)]!);
  });
  return { request, provider: { request } as unknown as EIP1193Provider };
};

const wallet = (...answers: Answer[]) => walletOn(SEPOLIA_HEX, ...answers);

/** How often the wallet was asked for the receipt. */
const asks = ({ mock }: ReturnType<typeof walletOn>['request']) =>
  mock.calls.filter(([{ method }]) => method === 'eth_getTransactionReceipt').length;

/** Moves the fake clock by `ms` and lets the promises it released settle. */
const advance = (ms: number) => vi.advanceTimersByTimeAsync(ms);

describe('waitForReceipt', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('confirms at once when the receipt is already there', async () => {
    const { request, provider } = wallet({ status: '0x1' });

    await expect(waitForReceipt(provider, SENT)).resolves.toBe('confirmed');
    expect(asks(request)).toBe(1);
    expect(request).toHaveBeenCalledWith({ method: 'eth_getTransactionReceipt', params: [HASH] });
  });

  it('reports a revert when the receipt status is 0x0', async () => {
    const { provider } = wallet({ status: '0x0' });

    await expect(waitForReceipt(provider, SENT)).resolves.toBe('reverted');
  });

  it.each<[string, Answer]>([
    ['is empty', {}],
    ['has no status', { status: undefined }],
    ['has a status that is neither', { status: '0x2' }],
  ])('keeps asking while the receipt %s', async (_what, odd) => {
    const { request, provider } = wallet(odd, { status: '0x1' });
    const result = waitForReceipt(provider, SENT);

    await advance(0);
    await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('confirmed');
    expect(asks(request)).toBe(2);
  });

  it('asks again every interval until the receipt arrives', async () => {
    const { request, provider } = wallet(null, null, { status: '0x1' });
    const result = waitForReceipt(provider, SENT);
    await advance(0);
    expect(asks(request)).toBe(1);

    await advance(INTERVAL_MS - 1);
    expect(asks(request)).toBe(1);
    await advance(1);
    expect(asks(request)).toBe(2);
    await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('confirmed');
    expect(asks(request)).toBe(3);
  });

  it('keeps asking through errors from the wallet', async () => {
    const { request, provider } = wallet(new Error('rpc down'), null, { status: '0x1' });
    const result = waitForReceipt(provider, SENT);

    await advance(0);
    await advance(INTERVAL_MS);
    await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('confirmed');
    expect(asks(request)).toBe(3);
  });

  it('times out when no receipt arrives within the timeout', async () => {
    const { request, provider } = wallet(null);
    const result = waitForReceipt(provider, SENT);

    await advance(0);
    for (let elapsed = 0; elapsed < TIMEOUT_MS; elapsed += INTERVAL_MS) await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('timedOut');
    const calls = asks(request);
    await advance(INTERVAL_MS * 3);
    expect(asks(request)).toBe(calls);
  });

  it('honours the interval and timeout it is given', async () => {
    const { request, provider } = wallet(null);
    const result = waitForReceipt(provider, SENT, { intervalMs: 10, timeoutMs: 25 });

    await advance(0);
    await advance(10);
    await advance(10);
    await advance(5);

    await expect(result).resolves.toBe('timedOut');
    expect(asks(request)).toBe(4);
  });

  it('asks once more when the device slept through the deadline during an ask', async () => {
    const { request, provider } = wallet(null, { status: '0x1' });
    const result = waitForReceipt(provider, SENT);
    vi.setSystemTime(Date.now() + TIMEOUT_MS * 2);

    await advance(0);
    await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('confirmed');
    expect(asks(request)).toBe(2);
  });

  it('waits past the timeout while the wallet is on another network', async () => {
    let chain = '0x1';
    const request = vi.fn(async ({ method }: { method: string; params?: unknown }) =>
      method === 'eth_chainId' ? chain : chain === SEPOLIA_HEX ? { status: '0x1' } : null,
    );
    const provider = { request } as unknown as EIP1193Provider;
    const settled = vi.fn();
    void waitForReceipt(provider, SENT, { timeoutMs: INTERVAL_MS }).then(settled);

    await advance(0);
    for (let round = 0; round < 5; round += 1) await advance(INTERVAL_MS);
    expect(settled).not.toHaveBeenCalled();

    chain = SEPOLIA_HEX;
    await advance(INTERVAL_MS);
    expect(settled).toHaveBeenCalledWith('confirmed');
  });

  it('ends soon after the timeout when the wallet leaves every request open', async () => {
    const timeoutMs = 30_000;
    const { provider } = walletOn('never', 'never');
    const settled = vi.fn();
    void waitForReceipt(provider, SENT, { timeoutMs, onNoReceipt: vi.fn() }).then(settled);
    const pass = async (ms: number) => {
      for (let elapsed = 0; elapsed < ms; elapsed += 1_000) await advance(1_000);
    };

    await pass(timeoutMs);
    expect(settled).not.toHaveBeenCalled();
    // The round under way at the timeout and the last one, each a receipt and a chain.
    await pass(READ_TIMEOUT_MS * 4);

    expect(settled).toHaveBeenCalledWith('timedOut');
  });

  it.each<[boolean, string, Answer]>([
    [false, 'is on another chain', '0x1'],
    [true, 'is on the chain', SEPOLIA_HEX],
    [true, 'cannot say its chain', new Error('down')],
    [true, 'leaves the question open', 'never'],
  ])('passes %s to onNoReceipt when the wallet %s', async (onChain, _when, chain) => {
    const { provider } = walletOn(chain, null, { status: '0x1' });
    const onNoReceipt = vi.fn();
    const result = waitForReceipt(provider, SENT, { onNoReceipt });

    await advance(0);
    await advance(READ_TIMEOUT_MS);
    await advance(INTERVAL_MS);

    await expect(result).resolves.toBe('confirmed');
    expect(onNoReceipt).toHaveBeenCalledTimes(1);
    expect(onNoReceipt).toHaveBeenCalledWith(onChain);
  });
});
