import type { ReactNode } from 'react';
import { act, render, screen } from '../../testUtils';
import { SceneFrame } from '../../../components/Scene';

const NOTICE = '3D is unavailable. Use the list below.';

const BrokenScene = (): never => {
  throw new Error('Error creating WebGL context.');
};

const renderFrame = async (scene: ReactNode, onError?: () => void) => {
  await act(async () => {
    render(
      <SceneFrame placeholder={<span>Still picture</span>} notice={NOTICE} onError={onError}>
        {scene}
      </SceneFrame>,
    );
  });
};

describe('SceneFrame', () => {
  afterEach(() => vi.restoreAllMocks());

  it('renders the scene, a decorative placeholder and no status', async () => {
    await renderFrame(<p>Scene</p>);

    expect(screen.getByText('Scene')).toBeInTheDocument();
    expect(screen.getByText('Still picture').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows the notice, keeps the placeholder and reports it when the scene throws', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onError = vi.fn();

    await renderFrame(<BrokenScene />, onError);

    expect(screen.getByRole('status')).toHaveTextContent(NOTICE);
    expect(screen.getByText('Still picture')).toBeInTheDocument();
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
