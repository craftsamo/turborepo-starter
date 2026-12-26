import { render, screen } from '../testUtils';

/**
 * Loads the lazy theme provider of `render`. Once loaded it renders synchronously, so that no test
 * has to wait for it under fake timers.
 */
export async function loadTheme() {
  const view = render(<p>ready</p>);
  await screen.findByText('ready');
  view.unmount();
}
