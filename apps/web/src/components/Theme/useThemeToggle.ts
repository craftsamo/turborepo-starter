'use client';

import { useSyncExternalStore } from 'react';
import { useTheme } from 'next-themes';

/** Hydration happens once, so there is nothing to listen to. */
const subscribe = () => () => {};

/**
 * Shared light/dark toggle action for the navigation, with the theme that is on.
 * The server cannot know the theme, so it is `undefined` until hydration.
 */
export const useThemeToggle = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  const known = hydrated && resolvedTheme !== undefined;
  const theme = known ? (resolvedTheme === 'dark' ? 'dark' : 'light') : undefined;

  const toggle = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setTheme(isDark ? 'light' : 'dark');
  };

  return { theme, toggle } as const;
};
