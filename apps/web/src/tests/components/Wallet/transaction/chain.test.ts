import type { EIP1193Provider } from 'viem';
import { foundry, sepolia } from 'viem/chains';
import { ensureChain } from '@/components/Wallet/transaction/chain';
import { SEPOLIA_HEX } from '../../../helpers/fixtures';

/** Longer than a switched wallet is given to report its new chain. */
const PAST_SWITCH_SETTLE_MS = 2_500;
/** How long a read is waited for. */
const READ_TIMEOUT_MS = 10_000;

const errorWith = (code: number) => Object.assign(new Error(`code ${code}`), { code });

/** Runs `ensureChain` to its end without waiting for its timers in real time. */
const settle = async <T>(result: Promise<T>, ms = PAST_SWITCH_SETTLE_MS) => {
  await vi.advanceTimersByTimeAsync(ms);
  return result;
};

interface Wallet {
  /** What `eth_chainId` answers, one per call. */
  chains?: string[];
  /** What `eth_chainId` answers once `chains` is used up. */
  then?: string;
  /** What each `wallet_switchEthereumChain` throws in turn; a missing entry succeeds. */
  switchErrors?: unknown[];
  /** What `wallet_addEthereumChain` throws, if anything. */
  addError?: unknown;
}

const wallet = ({ chains = [], then = SEPOLIA_HEX, switchErrors = [], addError }: Wallet) => {
  const request = vi.fn(async ({ method }: { method: string; params?: unknown }) => {
    if (method === 'eth_chainId') return chains.shift() ?? then;
    if (method === 'wallet_switchEthereumChain') {
      const error = switchErrors.shift();
      if (error) throw error;
      return null;
    }
    if (method === 'wallet_addEthereumChain') {
      if (addError) throw addError;
      return null;
    }
    throw new Error(`Unexpected ${method}`);
  });
  return { request, provider: { request } as unknown as EIP1193Provider };
};

const methods = (request: ReturnType<typeof wallet>['request']) =>
  request.mock.calls.map(([{ method }]) => method);

afterEach(() => {
  vi.useRealTimers();
});

describe('ensureChain', () => {
  it('is ok without asking anything more when the wallet is already on the chain', async () => {
    const { request, provider } = wallet({ chains: [SEPOLIA_HEX] });
    const onSwitchRequested = vi.fn();

    await expect(ensureChain(provider, sepolia, onSwitchRequested)).resolves.toBe('ok');
    expect(methods(request)).toEqual(['eth_chainId']);
    expect(onSwitchRequested).not.toHaveBeenCalled();
  });

  it('asks to switch to the chain, and is ok once the wallet reports it', async () => {
    const { request, provider } = wallet({ chains: ['0x1', SEPOLIA_HEX] });

    await expect(ensureChain(provider, sepolia)).resolves.toBe('ok');
    expect(methods(request)).toEqual(['eth_chainId', 'wallet_switchEthereumChain', 'eth_chainId']);
    expect(request).toHaveBeenCalledWith({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: SEPOLIA_HEX }],
    });
  });

  it('signals the switch request just before the wallet is asked to switch', async () => {
    const { request, provider } = wallet({ chains: ['0x1', SEPOLIA_HEX] });
    const calledAfter: string[] = [];
    const onSwitchRequested = vi.fn(() => calledAfter.push(...methods(request)));

    await ensureChain(provider, sepolia, onSwitchRequested);

    expect(onSwitchRequested).toHaveBeenCalledTimes(1);
    expect(calledAfter).toEqual(['eth_chainId']);
  });

  it('is rejected when the person declines the switch (4001)', async () => {
    const { request, provider } = wallet({ chains: ['0x1'], switchErrors: [errorWith(4001)] });
    const onSwitchRequested = vi.fn();

    await expect(ensureChain(provider, sepolia, onSwitchRequested)).resolves.toBe('rejected');
    expect(onSwitchRequested).toHaveBeenCalledTimes(1);
    expect(methods(request)).not.toContain('wallet_addEthereumChain');
  });

  it('is ok when the wallet reports the chain a moment after the switch resolved', async () => {
    vi.useFakeTimers();
    const { request, provider } = wallet({ chains: ['0x1', '0x1', '0x1'] });

    await expect(settle(ensureChain(provider, sepolia))).resolves.toBe('ok');
    expect(methods(request).filter((method) => method === 'eth_chainId')).toHaveLength(4);
  });

  it('fails when the wallet says it switched but still reports another chain', async () => {
    vi.useFakeTimers();
    const { provider } = wallet({ then: '0x1' });

    await expect(settle(ensureChain(provider, sepolia))).resolves.toBe('failed');
  });

  it('fails when the wallet never says which chain it is on', async () => {
    vi.useFakeTimers();
    const silent = {
      request: vi.fn(() => new Promise(() => {})),
    } as unknown as EIP1193Provider;

    await expect(settle(ensureChain(silent, sepolia), READ_TIMEOUT_MS)).resolves.toBe('failed');
  });

  it('fails on any other error, including a wallet that cannot say its chain', async () => {
    const other = wallet({ chains: ['0x1'], switchErrors: [new Error('boom')] });
    await expect(ensureChain(other.provider, sepolia)).resolves.toBe('failed');

    const broken = {
      request: vi.fn().mockRejectedValue(new Error('down')),
    } as unknown as EIP1193Provider;
    await expect(ensureChain(broken, sepolia)).resolves.toBe('failed');
  });
});

describe('ensureChain with a chain the wallet does not know', () => {
  it('is ok when the wallet switches to the chain it adds', async () => {
    const { request, provider } = wallet({
      chains: ['0x1', SEPOLIA_HEX],
      switchErrors: [errorWith(4902)],
    });

    await expect(ensureChain(provider, sepolia)).resolves.toBe('ok');
    expect(methods(request)).toEqual([
      'eth_chainId',
      'wallet_switchEthereumChain',
      'wallet_addEthereumChain',
      'eth_chainId',
    ]);
  });

  it('asks to switch once more when the wallet only adds the chain', async () => {
    const { request, provider } = wallet({
      chains: ['0x1', '0x1', SEPOLIA_HEX],
      switchErrors: [errorWith(4902)],
    });
    const onSwitchRequested = vi.fn();

    await expect(ensureChain(provider, sepolia, onSwitchRequested)).resolves.toBe('ok');
    expect(methods(request)).toEqual([
      'eth_chainId',
      'wallet_switchEthereumChain',
      'wallet_addEthereumChain',
      'eth_chainId',
      'wallet_switchEthereumChain',
      'eth_chainId',
    ]);
    expect(onSwitchRequested).toHaveBeenCalledTimes(1);
  });

  it('gives the wallet the public definition of the chain (EIP-3085)', async () => {
    const { request, provider } = wallet({ chains: ['0x1'], switchErrors: [errorWith(4902)] });

    await ensureChain(provider, sepolia);

    expect(request).toHaveBeenCalledWith({
      method: 'wallet_addEthereumChain',
      params: [
        {
          chainId: SEPOLIA_HEX,
          chainName: 'Sepolia',
          nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
          rpcUrls: sepolia.rpcUrls.default.http,
          blockExplorerUrls: ['https://sepolia.etherscan.io'],
        },
      ],
    });
  });

  it('names no explorer for a chain without one', async () => {
    const { request, provider } = wallet({
      chains: ['0x1', '0x7a69'],
      switchErrors: [errorWith(4902)],
    });

    await expect(ensureChain(provider, foundry)).resolves.toBe('ok');

    const [added] = request.mock.calls
      .map(([args]) => args)
      .filter(({ method }) => method === 'wallet_addEthereumChain');
    const [parameter] = added?.params as object[];
    expect(parameter).toMatchObject({ chainId: '0x7a69', chainName: 'Foundry' });
    expect(parameter).not.toHaveProperty('blockExplorerUrls');
  });

  it.each([
    ['the cause', Object.assign(new Error('wrapped'), { cause: errorWith(4902) })],
    [
      'data.originalError',
      Object.assign(new Error('nested'), { code: -32603, data: { originalError: { code: 4902 } } }),
    ],
  ])('recognizes 4902 on %s', async (_where, error) => {
    const { request, provider } = wallet({
      chains: ['0x1', SEPOLIA_HEX],
      switchErrors: [error],
    });

    await expect(ensureChain(provider, sepolia)).resolves.toBe('ok');
    expect(methods(request)).toContain('wallet_addEthereumChain');
  });

  it('is rejected when the person declines adding the chain', async () => {
    const { request, provider } = wallet({
      chains: ['0x1'],
      switchErrors: [errorWith(4902)],
      addError: errorWith(4001),
    });

    await expect(ensureChain(provider, sepolia)).resolves.toBe('rejected');
    expect(methods(request).at(-1)).toBe('wallet_addEthereumChain');
  });

  it('is unsupported when the wallet cannot add the chain', async () => {
    const { provider } = wallet({
      chains: ['0x1'],
      switchErrors: [errorWith(4902)],
      addError: errorWith(4200),
    });

    await expect(ensureChain(provider, sepolia)).resolves.toBe('unsupported');
  });

  it.each([
    ['rejected', 'declines it', errorWith(4001)],
    ['unsupported', 'still does not know the chain', errorWith(4902)],
    ['failed', 'fails otherwise', new Error('boom')],
  ] as const)('is %s when the second switch %s', async (result, _when, error) => {
    const { provider } = wallet({
      chains: ['0x1', '0x1'],
      switchErrors: [errorWith(4902), error],
    });

    await expect(ensureChain(provider, sepolia)).resolves.toBe(result);
  });

  it('fails when the second switch leaves the wallet on another chain', async () => {
    vi.useFakeTimers();
    const { provider } = wallet({ then: '0x1', switchErrors: [errorWith(4902)] });

    await expect(settle(ensureChain(provider, sepolia))).resolves.toBe('failed');
  });
});
