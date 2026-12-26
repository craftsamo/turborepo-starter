import { Moon, Sun } from 'lucide-react';

/** The sun or the moon, whichever theme is on. */
export const ThemeIcons = () => (
  <>
    <Sun aria-hidden='true' className='size-5 dark:hidden' />
    <Moon aria-hidden='true' className='hidden size-5 dark:block' />
  </>
);
