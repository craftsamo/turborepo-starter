import { Moon, Sun } from 'lucide-react';

/** The sun or the moon, whichever theme is on. */
export const ThemeIcons = () => (
  <>
    <Sun aria-hidden='true' className='dark:hidden' />
    <Moon aria-hidden='true' className='hidden dark:block' />
  </>
);
