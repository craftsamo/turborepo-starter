'use client';

import { ThemeIcons, useThemeToggle } from '../Theme';
import type { NavTool } from './types';

/**
 * The buttons beside the destinations. A project adds its own here, such as a
 * language switch, and every screen has it. A single one is there itself; from
 * two on they are stowed behind one button.
 */
export const useNavTools = (): NavTool[] => {
  const { toggle } = useThemeToggle();

  return [{ label: 'Toggle color theme', icon: <ThemeIcons />, text: 'Theme', onPress: toggle }];
};
