'use client';

import { ThemeIcons, ThemeText, useThemeToggle } from '../Theme';
import type { NavTool } from './types';

/** Each says which theme is on and what a press does. */
const themeLabels = {
  light: 'Light theme, switch to dark',
  dark: 'Dark theme, switch to light',
};

/**
 * The buttons beside the destinations. A project adds its own here, such as a
 * language switch, and every screen has it. A single one is there itself; from
 * two on they are stowed behind one button.
 */
export const useNavTools = (): NavTool[] => {
  const { theme, toggle } = useThemeToggle();

  return [
    {
      id: 'theme',
      label: theme ? themeLabels[theme] : 'Toggle color theme',
      icon: <ThemeIcons />,
      text: <ThemeText light='Light' dark='Dark' />,
      onPress: toggle,
    },
  ];
};
