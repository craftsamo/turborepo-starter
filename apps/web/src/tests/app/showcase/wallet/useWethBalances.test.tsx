import { useWethBalances } from '../../../../app/(app)/(wallet)/showcase/wallet/_components/useWethBalances';
import { ALICE } from '../../../helpers/fixtures';
import { act, renderHook } from '../../../testUtils';

interface Held {
  init: RequestInit;
  answer: (eth: string, weth: string) => Promise<void>;
  fail: () => Promise<void>;
}

/** A `fetch` that holds every request until the test answers it. */
const holdFetch = () => {
  const held: Held[] = [];
  const fetchMock = vi.fn(
    (_url: string, init: RequestInit) =>
      new Promise((resolve) => {
        const respond = (ok: boolean, body: object) =>
          act(async () => resolve({ ok, status: ok ? 200 : 502, json: async () => body }));
        held.push({
          init,
          answer: (eth, weth) => respond(true, { eth, weth }),
          fail: () => respond(false, { error: 'readFailed' }),
        });
      }),
  );
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, held };
};

describe('useWethBalances', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the balances of the address through the server', async () => {
    const { fetchMock, held } = holdFetch();
    const { result } = renderHook(() => useWethBalances(ALICE));
    expect(result.current).toMatchObject({ balances: null, failed: false });

    await held[0].answer('2', '3');

    expect(result.current.balances).toEqual({ eth: 2n, weth: 3n });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/showcase/weth',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ address: ALICE }),
        cache: 'no-store',
      }),
    );
  });

  it('keeps the balances while reading them again', async () => {
    const { held } = holdFetch();
    const { result } = renderHook(() => useWethBalances(ALICE));
    await held[0].answer('2', '3');
    const { reload } = result.current;

    act(() => reload());

    expect(result.current.balances).toEqual({ eth: 2n, weth: 3n });
    await held[1].answer('1', '4');
    expect(result.current.balances).toEqual({ eth: 1n, weth: 4n });
    expect(result.current.reload).toBe(reload);
  });

  it('forgets the balances when a read fails, and the failure on the next try', async () => {
    const { held } = holdFetch();
    const { result } = renderHook(() => useWethBalances(ALICE));
    await held[0].answer('2', '3');

    act(() => result.current.reload());
    await held[1].fail();
    expect(result.current).toMatchObject({ balances: null, failed: true });

    act(() => result.current.reload());
    expect(result.current).toMatchObject({ balances: null, failed: false });
    await held[2].answer('5', '6');
    expect(result.current).toMatchObject({ balances: { eth: 5n, weth: 6n }, failed: false });
  });

  it('ignores the answer of a request that was superseded', async () => {
    const { held } = holdFetch();
    const { result } = renderHook(() => useWethBalances(ALICE));

    act(() => result.current.reload());
    expect(held[0].init.signal?.aborted).toBe(true);
    await held[1].answer('5', '6');
    await held[0].answer('2', '3');

    expect(result.current.balances).toEqual({ eth: 5n, weth: 6n });
  });

  it('aborts the read on unmount', () => {
    const { held } = holdFetch();
    const { unmount } = renderHook(() => useWethBalances(ALICE));

    unmount();

    expect(held[0].init.signal?.aborted).toBe(true);
  });
});
