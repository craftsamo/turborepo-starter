import { act, renderHook } from '../../testUtils';
import { useReducedMotion } from '../../../components/Scene';

describe('useReducedMotion', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('returns the media query value and follows its changes', () => {
    const listeners = new Set<() => void>();
    let reduced = true;

    vi.stubGlobal(
      'matchMedia',
      vi.fn((media: string) => ({
        get matches() {
          return media === '(prefers-reduced-motion: reduce)' && reduced;
        },
        addEventListener: (_: 'change', listener: () => void) => listeners.add(listener),
        removeEventListener: (_: 'change', listener: () => void) => listeners.delete(listener),
      })),
    );

    const { result, unmount } = renderHook(() => useReducedMotion());

    expect(result.current).toBe(true);

    act(() => {
      reduced = false;
      listeners.forEach((listener) => listener());
    });

    expect(result.current).toBe(false);

    unmount();

    expect(listeners.size).toBe(0);
  });
});
