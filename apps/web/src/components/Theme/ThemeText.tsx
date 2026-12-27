interface ThemeTextProps {
  /** Shown while the light theme is on. */
  light: string;
  /** Shown while the dark theme is on. */
  dark: string;
}

/** A word for whichever theme is on. CSS picks it, so it is right before hydration too. */
export const ThemeText = ({ light, dark }: ThemeTextProps) => (
  <>
    <span className='dark:hidden'>{light}</span>
    <span className='hidden dark:inline'>{dark}</span>
  </>
);
