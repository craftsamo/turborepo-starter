'use client';

import { useState, type ReactNode } from 'react';
import { Canvas, useFrame, type CanvasProps } from '@react-three/fiber';
import { NoToneMapping } from 'three';

/** Keeps theme colors identical to the CSS ones; R3F's default is ACES tone mapping. */
const rendererSettings = { toneMapping: NoToneMapping };

interface SceneCanvasProps {
  /** What the scene shows; the canvas is exposed as one image with this name. */
  label: string;
  /** Initial camera. */
  camera?: CanvasProps['camera'];
  children: ReactNode;
}

const FirstFrameProbe = ({ onFrame }: { onFrame: () => void }) => {
  useFrame(() => onFrame());
  return null;
};

/**
 * The app's single `Canvas` setup, so a later move to R3F v10 (which moves `shadows` and renames
 * `gl`) touches one file. Frames are drawn on demand, and the wrapper carries `data-drawn` once
 * the first one is out.
 */
export const SceneCanvas = ({ label, camera, children }: SceneCanvasProps) => {
  const [drawn, setDrawn] = useState(false);

  return (
    <Canvas
      role='img'
      aria-label={label}
      data-drawn={drawn || undefined}
      // drei's OrbitControls sets an inline `touch-action: none` here, which stops touch scrolling
      // over the canvas. The important class wins: vertical swipes scroll the page, horizontal
      // drags still reach the scene.
      className='touch-pan-y!'
      camera={camera}
      dpr={[1, 2]}
      frameloop='demand'
      // R3F's default for `shadows` is PCFSoftShadowMap, which three 0.186+ removed.
      shadows='percentage'
      gl={rendererSettings}
    >
      {!drawn && <FirstFrameProbe onFrame={() => setDrawn(true)} />}
      {children}
    </Canvas>
  );
};
