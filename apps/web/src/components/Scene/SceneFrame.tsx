'use client';

import { Component, type ReactNode } from 'react';
import { cn } from '@workspace/ui/lib/utils';

interface SceneFrameProps {
  /** Still picture shown until the scene has drawn, and kept where it cannot run. Decorative: hidden from assistive technology. */
  placeholder: ReactNode;
  /** Says that the scene is unavailable and what to use instead. */
  notice: string;
  /** Called when the scene cannot run, e.g. to hide controls that only act on it. */
  onError?: () => void;
  /** Sets the box's height; the scene fills it. */
  className?: string;
  children: ReactNode;
}

type SceneErrorBoundaryProps = Pick<SceneFrameProps, 'notice' | 'onError' | 'children'>;

class SceneErrorBoundary extends Component<SceneErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <p
        role='status'
        className='bg-card/90 text-muted-foreground absolute inset-x-0 bottom-0 p-3 text-center text-sm'
      >
        {this.props.notice}
      </p>
    );
  }
}

/**
 * The box a 3D scene lives in: it shows `placeholder` until something inside carries `data-drawn`,
 * and swaps the scene for `notice` when it throws. R3F rethrows a failed renderer creation during
 * render, so without this boundary a browser without WebGL gets Next's error page instead of the
 * page.
 */
export const SceneFrame = ({
  placeholder,
  notice,
  onError,
  className,
  children,
}: SceneFrameProps) => (
  <div data-slot='scene-frame' className={cn('group/scene relative overflow-hidden', className)}>
    <div
      aria-hidden='true'
      className='absolute inset-0 transition-opacity duration-300 group-has-data-drawn/scene:opacity-0 motion-reduce:transition-none'
    >
      {placeholder}
    </div>
    <SceneErrorBoundary notice={notice} onError={onError}>
      {children}
    </SceneErrorBoundary>
  </div>
);
