'use client';

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';

/**
 * Longest step (s) passed on: with `frameloop='demand'` the first delta after an idle spell is the
 * whole idle time.
 */
const MAX_STEP = 1 / 20;

/**
 * Drives motion on an on-demand canvas. `step` gets the seconds since the last frame and returns
 * whether it has not arrived yet, which requests another frame.
 */
export const useSceneAnimation = (step: (delta: number) => boolean): void => {
  const invalidate = useThree((state) => state.invalidate);

  useFrame((_, delta) => {
    if (step(Math.min(delta, MAX_STEP))) invalidate();
  });

  // A render may change what `step` heads for, and an idle canvas would not notice.
  useEffect(() => {
    invalidate();
  });
};
