'use client';

import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';

/** Whether any of the canvas is in view, to stop continuous motion nobody sees. */
export const useCanvasOnScreen = (): boolean => {
  const canvas = useThree((state) => state.gl.domElement);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const latest = entries[entries.length - 1];
      if (latest) setOnScreen(latest.isIntersecting);
    });

    observer.observe(canvas);
    return () => observer.disconnect();
  }, [canvas]);

  return onScreen;
};
