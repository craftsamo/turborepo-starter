import type { ComponentProps } from 'react';
import { act, render, screen, userEvent } from '../../../testUtils';
import ThreePage from '../../../../app/(app)/showcase/three/page';
import type { LayerPath } from '../../../../app/(app)/showcase/three/_components/layers';
import type { WorkspaceScene } from '../../../../app/(app)/showcase/three/_scene/WorkspaceScene';

const scene = vi.hoisted(() => ({ broken: false }));

vi.mock('../../../../app/(app)/showcase/three/_scene/WorkspaceScene', () => ({
  WorkspaceScene: ({ onSelect, ...props }: ComponentProps<typeof WorkspaceScene>) => {
    if (scene.broken) throw new Error('Error creating WebGL context.');

    return (
      <>
        <pre data-testid='scene-props'>{JSON.stringify(props)}</pre>
        <button type='button' onClick={() => onSelect('packages/ui')}>
          Pick in scene
        </button>
      </>
    );
  },
}));

const renderPage = async () => {
  await act(async () => {
    render(await ThreePage());
  });
};

const sceneProps = async () =>
  JSON.parse((await screen.findByTestId('scene-props')).textContent!) as unknown;

const layerButton = (path: LayerPath) => screen.getByRole('button', { name: path });

describe('ThreePage', () => {
  afterEach(() => {
    scene.broken = false;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('starts with the app layer selected', async () => {
    await renderPage();

    expect(
      screen.getByRole('heading', { name: 'See the workspace in depth.' }),
    ).toBeInTheDocument();
    expect(layerButton('apps/web')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Next.js 16 application');
    expect(await sceneProps()).toEqual({ selected: 'apps/web', expanded: true, turning: true });
  });

  it('passes a layer chosen in the list to the scene', async () => {
    const user = userEvent.setup();
    await renderPage();
    await screen.findByTestId('scene-props');

    await user.click(layerButton('packages/types'));

    expect(await sceneProps()).toMatchObject({ selected: 'packages/types' });
  });

  it('shows a layer chosen in the scene in the list and the status', async () => {
    const user = userEvent.setup();
    await renderPage();

    await user.click(await screen.findByRole('button', { name: 'Pick in scene' }));

    expect(layerButton('packages/ui')).toHaveAttribute('aria-pressed', 'true');
    expect(layerButton('apps/web')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('Shared interface primitives');
  });

  it('toggles the spacing and the rotation', async () => {
    const user = userEvent.setup();
    await renderPage();
    await screen.findByTestId('scene-props');

    await user.click(screen.getByRole('button', { name: 'Collapse' }));
    await user.click(screen.getByRole('button', { name: 'Pause' }));
    expect(await sceneProps()).toMatchObject({ expanded: false, turning: false });

    await user.click(screen.getByRole('button', { name: 'Expand' }));
    await user.click(screen.getByRole('button', { name: 'Rotate' }));
    expect(await sceneProps()).toMatchObject({ expanded: true, turning: true });
  });

  it('does not turn by itself for a reader who prefers reduced motion', async () => {
    const matchMedia = window.matchMedia;
    vi.stubGlobal('matchMedia', (query: string) => ({
      ...matchMedia(query),
      matches: query === '(prefers-reduced-motion: reduce)',
    }));

    await renderPage();

    expect(screen.getByRole('button', { name: 'Rotate' })).toBeInTheDocument();
    expect(await sceneProps()).toMatchObject({ turning: false });
  });

  it('keeps the list working, without the scene controls, when the scene fails', async () => {
    scene.broken = true;
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    await renderPage();

    expect(
      await screen.findByText(
        'The 3D view is not available in this browser. Pick a layer from the list instead.',
      ),
    ).toBeInTheDocument();

    await user.click(layerButton('packages/constants'));

    expect(layerButton('packages/constants')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('Runtime configuration')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Collapse' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause' })).not.toBeInTheDocument();
  });
});
