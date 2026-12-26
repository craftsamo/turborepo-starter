'use client';

import { Button } from '@workspace/ui/components/button';
import { ThemeIcons } from './ThemeIcons';
import { useThemeToggle } from './useThemeToggle';

/**
 * Icon button that toggles between light and dark themes.
 */
export const ThemeToggle = ({ className }: { className?: string }) => {
  const { toggle } = useThemeToggle();
  return (
    <Button
      size='icon'
      variant='ghost'
      className={className}
      aria-label='Toggle color theme'
      onClick={toggle}
    >
      <ThemeIcons />
    </Button>
  );
};
