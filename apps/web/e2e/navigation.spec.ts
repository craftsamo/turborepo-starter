import { expect, test, type Page } from '@playwright/test';

/** The navigation at work. Where it is and what it covers is in layout.spec.ts. */

/**
 * Presses the theme button until the theme changes. Before hydration a press
 * does nothing, or leaves the app when it is on a link, so this also tells when
 * the page is ready for a press that must count.
 */
const toggleTheme = async (page: Page) => {
  const html = page.locator('html');
  const dark = await html.evaluate((el) => el.classList.contains('dark'));
  await expect(async () => {
    await page.getByRole('button', { name: 'Toggle color theme' }).click();
    await expect(html).toHaveClass(new RegExp(`\\b${dark ? 'light' : 'dark'}\\b`), {
      timeout: 1_000,
    });
  }).toPass();
};

test('the theme button works where it stands', async ({ page }) => {
  await page.goto('/showcase');

  // A real press, since the button lies on glass over the page.
  await toggleTheme(page);
});
