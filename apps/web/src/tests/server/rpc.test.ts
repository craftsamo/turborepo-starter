const { httpUrl } = vi.hoisted(() => ({ httpUrl: vi.fn() }));

vi.mock('viem', async (importOriginal) => {
  const viem = await importOriginal<typeof import('viem')>();
  return {
    ...viem,
    http: (url?: string) => {
      httpUrl(url);
      return viem.http(url);
    },
  };
});

const loadRpc = () => import('@/server/rpc');

beforeEach(() => {
  vi.resetModules();
  httpUrl.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('getRpcClient', () => {
  it.each([
    ['unset', undefined, undefined],
    ['blank', '   ', undefined],
    ['set', '  https://rpc.example.test/key  ', 'https://rpc.example.test/key'],
  ])('passes the URL to the transport when WEB_RPC_URL is %s', async (_label, value, url) => {
    vi.stubEnv('WEB_RPC_URL', value);
    const { getRpcClient } = await loadRpc();

    getRpcClient();

    expect(httpUrl.mock.calls).toEqual([[url]]);
  });

  it('reads the URL on first use and creates one client', async () => {
    const { getRpcClient } = await loadRpc();
    expect(httpUrl).not.toHaveBeenCalled();
    vi.stubEnv('WEB_RPC_URL', 'https://rpc.example.test/key');

    const client = getRpcClient();

    expect(getRpcClient()).toBe(client);
    expect(httpUrl.mock.calls).toEqual([['https://rpc.example.test/key']]);
  });
});
