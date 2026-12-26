import type { ComponentProps } from 'react';
import ReactThreeTestRenderer from '@react-three/test-renderer';
import { Color, type Mesh, type MeshStandardMaterial } from 'three';
import { layers, type LayerPath } from '../../../../../app/(app)/showcase/three/_components/layers';
import { LayerStack } from '../../../../../app/(app)/showcase/three/_scene/LayerStack';

/** Long enough for every slab to arrive. */
const SETTLE_FRAMES = 60;
const FRAME_SECONDS = 0.05;

const colors = { primary: new Color('red'), secondary: new Color('blue') };

const stack = (props: Partial<ComponentProps<typeof LayerStack>> = {}) => (
  <LayerStack
    selected='apps/web'
    expanded
    turning={false}
    colors={colors}
    onSelect={() => {}}
    {...props}
  />
);

type Renderer = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;

const settle = (renderer: Renderer) => renderer.advanceFrames(SETTLE_FRAMES, FRAME_SECONDS);

const findSlab = (renderer: Renderer, path: LayerPath) =>
  renderer.scene.findByProps({ name: path });

const slabMesh = (renderer: Renderer, path: LayerPath) => findSlab(renderer, path).instance as Mesh;

const slabColor = (renderer: Renderer, path: LayerPath) =>
  (slabMesh(renderer, path).material as MeshStandardMaterial).color;

const slabHeights = (renderer: Renderer) =>
  layers.map(({ path }) => slabMesh(renderer, path).position.y);

describe('LayerStack', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('settles the slabs top to bottom in layer order', async () => {
    const renderer = await ReactThreeTestRenderer.create(stack());

    await settle(renderer);

    const heights = slabHeights(renderer);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(new Set(heights).size).toBe(layers.length);
  });

  it('selects only the front layer on a click, and none on the release of a drag', async () => {
    const onSelect = vi.fn();
    const stopPropagation = vi.fn();
    const renderer = await ReactThreeTestRenderer.create(stack({ onSelect }));
    const slab = findSlab(renderer, 'packages/ui');

    await renderer.fireEvent(slab, 'click', { delta: 40 });
    expect(onSelect).not.toHaveBeenCalled();

    await renderer.fireEvent(slab, 'click', { delta: 0, stopPropagation });
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('packages/ui');
    expect(stopPropagation).toHaveBeenCalled();
  });

  it('colors the selected slab and slides it out', async () => {
    const renderer = await ReactThreeTestRenderer.create(stack({ selected: 'packages/types' }));

    await settle(renderer);

    for (const { path } of layers) {
      const selected = path === 'packages/types';
      expect(slabColor(renderer, path).equals(selected ? colors.primary : colors.secondary)).toBe(
        true,
      );
      expect(slabMesh(renderer, path).position.x > 0).toBe(selected);
    }
  });

  it('brings neighboring slabs closer when collapsed', async () => {
    const renderer = await ReactThreeTestRenderer.create(stack());
    await settle(renderer);
    const [top, below] = slabHeights(renderer);

    await renderer.update(stack({ expanded: false }));
    await settle(renderer);

    const [collapsedTop, collapsedBelow] = slabHeights(renderer);
    expect(collapsedTop! - collapsedBelow!).toBeLessThan(top! - below!);
  });

  it('moves the slabs at once for a reader who prefers reduced motion', async () => {
    const matchMedia = window.matchMedia;
    vi.stubGlobal('matchMedia', (query: string) => ({
      ...matchMedia(query),
      matches: query === '(prefers-reduced-motion: reduce)',
    }));
    const renderer = await ReactThreeTestRenderer.create(stack());

    await renderer.update(stack({ expanded: false }));
    await renderer.advanceFrames(1, 0.001);

    const heights = slabHeights(renderer);
    await settle(renderer);
    expect(heights).toEqual(slabHeights(renderer));
  });

  it('does not turn while the canvas is off screen', async () => {
    let report: (entries: { isIntersecting: boolean }[]) => void = () => {};
    vi.stubGlobal(
      'IntersectionObserver',
      vi.fn(function IntersectionObserver(callback: typeof report) {
        report = callback;
        return { observe: vi.fn(), disconnect: vi.fn() };
      }),
    );
    const renderer = await ReactThreeTestRenderer.create(stack({ turning: true }));
    const group = slabMesh(renderer, 'apps/web').parent!;

    await ReactThreeTestRenderer.act(async () => report([{ isIntersecting: false }]));
    await settle(renderer);
    expect(group.rotation.y).toBe(0);

    await ReactThreeTestRenderer.act(async () => report([{ isIntersecting: true }]));
    await settle(renderer);
    expect(group.rotation.y).toBeGreaterThan(0);
  });

  it('turns only while turning', async () => {
    const renderer = await ReactThreeTestRenderer.create(stack());
    const group = slabMesh(renderer, 'apps/web').parent!;

    await settle(renderer);
    expect(group.rotation.y).toBe(0);

    await renderer.update(stack({ turning: true }));
    await settle(renderer);
    const turned = group.rotation.y;
    expect(turned).toBeGreaterThan(0);

    await renderer.update(stack());
    await settle(renderer);
    expect(group.rotation.y).toBe(turned);
  });
});
