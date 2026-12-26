import { act, cleanup, renderHook } from '../../testUtils';
import { useSceneColors } from '../../../components/Scene/canvas';

const fakeContext = {
  fillStyle: '',
  clearRect: () => {},
  fillRect: () => {},
  getImageData() {
    const bytes = [1, 3, 5].map((start) => parseInt(this.fillStyle.slice(start, start + 2), 16));
    return { data: new Uint8ClampedArray([...bytes, 255]) };
  },
};

const root = document.documentElement;

describe('useSceneColors', () => {
  beforeEach(() => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(fakeContext as never);
    root.style.setProperty('--primary', '#4f39f6');
  });

  afterEach(() => {
    // Unmount first: removing the class would make a mounted hook re-read the removed token.
    cleanup();
    vi.restoreAllMocks();
    root.style.removeProperty('--primary');
    root.classList.remove('dark');
  });

  it('resolves a theme token to its color', () => {
    const { result } = renderHook(() => useSceneColors(['primary']));

    expect(result.current.primary.getHexString()).toBe('4f39f6');
  });

  it('keeps the same colors across renders', () => {
    const { result, rerender } = renderHook(() => useSceneColors(['primary']));
    const first = result.current;

    rerender();

    expect(result.current).toBe(first);
    expect(result.current.primary).toBe(first.primary);
  });

  it('reads the new values when the theme class changes', async () => {
    const { result } = renderHook(() => useSceneColors(['primary']));

    await act(async () => {
      root.style.setProperty('--primary', '#7c86ff');
      root.classList.add('dark');
    });

    expect(result.current.primary.getHexString()).toBe('7c86ff');
  });

  it('throws for an unknown token', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useSceneColors(['missing']))).toThrow(
      'Unknown theme token "--missing".',
    );
  });
});
