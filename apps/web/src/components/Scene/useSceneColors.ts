'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { Color, SRGBColorSpace } from 'three';

let context: CanvasRenderingContext2D | null = null;

/**
 * next-themes updates the `<html>` class in an effect that runs after this component's own, so
 * reading on `resolvedTheme` would return the previous theme's colors.
 */
const subscribe = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['class'] });
  return () => observer.disconnect();
};

const readTokens = (tokens: readonly string[]) => {
  const style = getComputedStyle(document.documentElement);

  return JSON.stringify(
    tokens.map((token) => {
      const value = style.getPropertyValue(`--${token}`).trim();
      if (!value) throw new Error(`Unknown theme token "--${token}".`);
      return [token, value];
    }),
  );
};

/**
 * Painted and read back as a pixel: three's own parser reads neither `oklch()` nor the `lab()` the
 * CSS build emits.
 */
const toColor = (value: string) => {
  if (!context) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    context = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!context) throw new Error('2D canvas is unavailable.');

  context.clearRect(0, 0, 1, 1);
  context.fillStyle = value;
  context.fillRect(0, 0, 1, 1);
  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;

  return new Color().setRGB(red / 255, green / 255, blue / 255, SRGBColorSpace);
};

/**
 * Theme CSS variables (named without the `--`) as three.js colors, following the theme. The object
 * and its colors keep their identity until the theme changes. Client only.
 */
export const useSceneColors = <Token extends string>(
  tokens: readonly Token[],
): Record<Token, Color> => {
  const snapshot = useSyncExternalStore(subscribe, () => readTokens(tokens));

  return useMemo(() => {
    const entries = JSON.parse(snapshot) as [Token, string][];
    return Object.fromEntries(entries.map(([token, value]) => [token, toColor(value)])) as Record<
      Token,
      Color
    >;
  }, [snapshot]);
};
