import { expect, type Page } from '@playwright/test';

/** The button of the sidebar, which is on the screen only from `lg` up. */
export const sidebarToggle = (page: Page) => page.getByRole('button', { name: 'Toggle Sidebar' });

/** Leaves only the icons of the sidebar. */
export const makeCompact = async (page: Page) => {
  const toggle = sidebarToggle(page);
  // Retried, since a press before hydration does nothing. One that counted is not repeated.
  await expect(async () => {
    if ((await toggle.getAttribute('aria-expanded')) === 'true') await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false', { timeout: 500 });
  }).toPass();
};
