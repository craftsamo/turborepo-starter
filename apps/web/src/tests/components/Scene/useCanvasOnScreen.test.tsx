import { act, renderHook } from '../../testUtils';
import { useCanvasOnScreen } from '../../../components/Scene/canvas';

const fiber = vi.hoisted(() => ({
  state: { gl: { domElement: {} as HTMLCanvasElement } },
}));

vi.mock('@react-three/fiber', () => ({
  useThree: (selector: (state: typeof fiber.state) => unknown) => selector(fiber.state),
}));

describe('useCanvasOnScreen', () => {
  const observe = vi.fn();
  const disconnect = vi.fn();
  let notify: (entries: { isIntersecting: boolean }[]) => void;

  beforeEach(() => {
    observe.mockClear();
    disconnect.mockClear();
    fiber.state.gl.domElement = document.createElement('canvas');
    vi.stubGlobal(
      'IntersectionObserver',
      vi.fn(function IntersectionObserver(callback: typeof notify) {
        notify = callback;
        return { observe, disconnect };
      }),
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('starts on screen and follows the latest entry for the canvas', () => {
    const { result } = renderHook(() => useCanvasOnScreen());

    expect(result.current).toBe(true);
    expect(observe).toHaveBeenCalledWith(fiber.state.gl.domElement);

    act(() => notify([{ isIntersecting: true }, { isIntersecting: false }]));
    expect(result.current).toBe(false);

    act(() => notify([{ isIntersecting: true }]));
    expect(result.current).toBe(true);
  });

  it('stops observing on unmount', () => {
    const { unmount } = renderHook(() => useCanvasOnScreen());
    expect(disconnect).not.toHaveBeenCalled();

    unmount();
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});
