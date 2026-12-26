import { expect, test, type Page } from '@playwright/test';
import { expand } from './disclosure';

/** The navigation at work. Where it is and what it covers is in layout.spec.ts. */

const preferencesButton = (page: Page) => page.getByRole('button', { name: 'Preferences' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });
const menu = (page: Page) => page.getByRole('navigation', { name: 'Menu' });
/** The tabs of the bar that is on screen: at the bottom of a phone, else at the top. */
const tabs = (page: Page) =>
  page.getByRole('navigation', { name: 'Primary' }).filter({ visible: true });
/** Its name changes with the theme, and says none before hydration. */
const themeButton = (page: Page) => page.getByRole('button', { name: /\btheme\b/ });

/**
 * Brings the stowed tools out, presses the theme button until the theme changes
 * and puts the tools away again. Before hydration a press does nothing, or leaves
 * the app when it is on a link, so this also tells when the page is ready for a
 * press that must count.
 */
const toggleTheme = async (page: Page) => {
  await expand(preferencesButton(page));
  const html = page.locator('html');
  const dark = await html.evaluate((el) => el.classList.contains('dark'));
  await expect(async () => {
    await themeButton(page).click();
    await expect(html).toHaveClass(new RegExp(`\\b${dark ? 'light' : 'dark'}\\b`), {
      timeout: 1_000,
    });
  }).toPass();
  await page.keyboard.press('Escape');
  await expect(preferencesButton(page)).toHaveAttribute('aria-expanded', 'false');
};

const openMenu = async (page: Page) => {
  await menuButton(page).click();
  await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
};

test('the theme button works where it stands', async ({ page }) => {
  await page.goto('/en/showcase');

  await expand(preferencesButton(page));
  await expect(themeButton(page)).toHaveAccessibleName('Light theme, switch to dark');
  // A real press, since the button lies on glass over the page.
  await toggleTheme(page);
  await expand(preferencesButton(page));
  await expect(themeButton(page)).toHaveAccessibleName('Dark theme, switch to light');
});

test('a stored theme is named without a hydration error', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => localStorage.setItem('theme', 'dark'));

  await page.goto('/en/showcase');

  await expand(preferencesButton(page));
  await expect(themeButton(page)).toHaveAccessibleName('Dark theme, switch to light');
  expect(errors).toEqual([]);
});

test('marks a pressed tab before its page has come', async ({ page }) => {
  await page.goto('/en');
  await toggleTheme(page);
  // The page is held back until its tab has been looked at.
  let release = () => {};
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\/showcase\?.*_rsc=/, async (route) => {
    await held;
    await route.continue();
  });
  // Leaves out what was fetched before the route was in place.
  await page.evaluate(() => window.history.replaceState(window.history.state, '', '/en?fresh'));
  const tab = tabs(page).getByRole('link', { name: 'Showcase' });
  await expect(tab).not.toHaveAttribute('aria-current', 'page');

  await tab.click();

  await expect(tab).toHaveAttribute('aria-current', 'page');
  release();
  await expect(page).toHaveURL(/\/en\/showcase$/);
  await expect(page.getByRole('heading', { name: 'Built to be touched.' })).toBeVisible();
  await expect(tab).toHaveAttribute('aria-current', 'page');
});

test.describe('the menu of a phone', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/en');
    test.skip(!(await menuButton(page).isVisible()), 'from sm up every item has a tab');
    await toggleTheme(page);
  });

  test('puts the tools away when the menu opens', async ({ page }) => {
    await expand(preferencesButton(page));

    await openMenu(page);

    await expect(preferencesButton(page)).toHaveAttribute('aria-expanded', 'false');
  });

  test('leads to a page that has no tab', async ({ page }) => {
    await openMenu(page);

    await menu(page).getByRole('link', { name: 'Streaming' }).click();

    await expect(page).toHaveURL(/\/en\/showcase\/streaming$/);
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    // Its parent has a tab, which stands for it.
    await expect(tabs(page).getByRole('link', { name: 'Showcase' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  test('closes on a press outside, which presses nothing on the page', async ({ page }) => {
    const link = page.getByRole('link', { name: 'Explore showcase' });
    const box = (await link.boundingBox())!;
    await openMenu(page);

    await page.mouse.click(box.x + 10, box.y + box.height / 2);

    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');
    await expect(page).toHaveURL(/\/en$/);
  });

  test('takes no second press where its button was', async ({ page }) => {
    // The button moves away, and the last item, on another site, comes under the finger. Held still
    // at two moments, since how soon a second press comes is up to the machine.
    const under = await menuButton(page).evaluate(async (button: HTMLElement) => {
      const { x, y, width, height } = button.getBoundingClientRect();
      const itemUnderFinger = () =>
        document.elementFromPoint(x + width / 2, y + height / 2)?.closest('a')?.textContent;
      const at = (time: number) => {
        for (const animation of document.getAnimations()) {
          animation.pause();
          animation.currentTime = time;
        }
        return itemUnderFinger();
      };
      button.click();
      await new Promise(requestAnimationFrame);
      return { soon: at(200), settled: at(1_000) };
    });

    expect(under.soon, 'a press right after the first').toBeUndefined();
    expect(under.settled, 'the item that is there').toBe('GitHub');
  });

  test('is reached by keyboard only while it is open', async ({ page }) => {
    const hasFocus = () => menu(page).evaluate((el) => el.matches(':focus-within'));

    await menuButton(page).focus();
    await page.keyboard.press('Tab');
    expect(await hasFocus(), 'focus must skip the closed menu').toBe(false);

    await openMenu(page);
    await menuButton(page).focus();
    await page.keyboard.press('Tab');
    expect(await hasFocus(), 'the open menu comes right after its button').toBe(true);

    await page.keyboard.press('Escape');
    await expect(menuButton(page)).toBeFocused();
  });

  test('opens without moving for readers who ask for less motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    // Pressed in the page, so that what the press starts still runs when it is listed.
    const moving = await menuButton(page).evaluate((button: HTMLElement) => {
      button.click();
      return new Promise<string[]>((resolve) => {
        requestAnimationFrame(() =>
          resolve(
            document
              .getAnimations()
              .map((animation) => (animation as CSSTransition).transitionProperty)
              .filter((property) => ['translate', 'grid-template-rows'].includes(property)),
          ),
        );
      });
    });

    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    expect(moving).toEqual([]);
  });
});
