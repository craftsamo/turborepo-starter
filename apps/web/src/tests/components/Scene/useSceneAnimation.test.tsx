import { renderHook } from '../../testUtils';
import { useSceneAnimation } from '../../../components/Scene/canvas';

const fiber = vi.hoisted(() => ({
  frame: undefined as ((state: unknown, delta: number) => void) | undefined,
  state: { invalidate: vi.fn() },
}));

vi.mock('@react-three/fiber', () => ({
  useFrame: (callback: (state: unknown, delta: number) => void) => {
    fiber.frame = callback;
  },
  useThree: (selector: (state: typeof fiber.state) => unknown) => selector(fiber.state),
}));

const drawFrame = (delta: number) => fiber.frame?.(fiber.state, delta);

describe('useSceneAnimation', () => {
  beforeEach(() => {
    fiber.frame = undefined;
    fiber.state.invalidate.mockClear();
  });

  it('passes the frame delta to step, capped after an idle spell', () => {
    const step = vi.fn(() => false);
    renderHook(() => useSceneAnimation(step));

    drawFrame(0.01);
    expect(step).toHaveBeenLastCalledWith(0.01);

    drawFrame(5);
    expect(step).toHaveBeenLastCalledWith(1 / 20);
  });

  it('requests another frame only while step returns true', () => {
    let moving = true;
    renderHook(() => useSceneAnimation(() => moving));
    fiber.state.invalidate.mockClear();

    drawFrame(0.01);
    expect(fiber.state.invalidate).toHaveBeenCalledTimes(1);

    moving = false;
    drawFrame(0.01);
    expect(fiber.state.invalidate).toHaveBeenCalledTimes(1);
  });

  it('requests a frame after every render', () => {
    const { rerender } = renderHook(() => useSceneAnimation(() => false));
    expect(fiber.state.invalidate).toHaveBeenCalledTimes(1);

    rerender();
    expect(fiber.state.invalidate).toHaveBeenCalledTimes(2);
  });
});
