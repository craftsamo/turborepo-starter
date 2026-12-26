import { expect, test, type Page } from '@playwright/test';
import { sidebarToggle } from './sidebar';

/** The dashboard at work. Where things are and what they cover is in layout.spec.ts. */

/**
 * Opens a page and waits until a press counts. Before hydration it does nothing, or
 * leaves the app when it is on a link.
 */
const open = async (page: Page, path: string) => {
  await page.goto(path);
  const html = page.locator('html');
  const dark = await html.evaluate((el) => el.classList.contains('dark'));
  await expect(async () => {
    // Its name changes with the theme.
    await page
      .getByRole('button', { name: /\btheme\b/ })
      .filter({ visible: true })
      .click();
    await expect(html).toHaveClass(new RegExp(`\\b${dark ? 'light' : 'dark'}\\b`), {
      timeout: 1_000,
    });
  }).toPass();
};

/** The navigation that is on screen: the sidebar, the top bar or the tabs of a phone. */
const nav = (page: Page) =>
  page.getByRole('navigation', { name: 'Primary' }).filter({ visible: true });
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const list = (page: Page) => page.getByRole('region', { name: 'Orders' });
const row = (page: Page, index: number) =>
  list(page).getByRole('listitem').nth(index).getByRole('link');

test.describe('the navigation of the dashboard', () => {
  test('leads to a page and marks it', async ({ page }) => {
    await open(page, '/dashboard');

    await nav(page).getByRole('link', { name: 'Settings' }).click();

    await expect(page).toHaveURL(/\/dashboard\/settings$/);
    await expect(title(page)).toHaveText('What customers read on their receipt.');
    await expect(nav(page).locator('[aria-current="page"]')).toHaveText('Settings');
  });

  test('has who is signed in and the items without a tab in the menu of a phone', async ({
    page,
  }) => {
    await open(page, '/dashboard');
    const button = page.getByRole('button', { name: 'Menu' });
    test.skip(!(await button.isVisible()), 'only a phone has the menu');

    await button.click();

    const menu = page.locator('[data-slot="bottom-menu"]');
    await expect(menu.getByText('demo@example.com')).toBeVisible();
    await menu.getByRole('link', { name: 'Showcase' }).click();
    await expect(page).toHaveURL(/\/showcase$/);
    await expect(page.getByRole('heading', { name: 'Built to be touched.' })).toBeVisible();
  });

  test.describe('in the sidebar', () => {
    test.beforeEach(async ({ page }) => {
      await open(page, '/dashboard');
      test.skip(
        !(await page.locator('[data-slot="sidebar"]').isVisible()),
        'the sidebar shows only from lg up',
      );
    });

    test('is still compact in the first response after a reload', async ({ page }) => {
      const toggle = sidebarToggle(page);
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');

      // The server knows, so the sidebar is never wide for a moment.
      const response = await page.request.get('/dashboard');
      expect(await response.text()).toContain('data-state="collapsed"');
      await page.reload();
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });

    test('still counts what waits, and names its icons, when it is compact', async ({ page }) => {
      const orders = nav(page).getByRole('link', { name: /^Orders \d+ to ship$/ });
      await expect(orders).toBeVisible();

      await sidebarToggle(page).click();

      await expect(orders).toBeVisible();
      await orders.hover();
      await expect(page.getByRole('tooltip')).toHaveText('Orders');
    });

    test('changes form at once for readers who ask for less motion', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' });

      const toggle = sidebarToggle(page);
      for (const form of ['compact', 'wide']) {
        // Pressed in the page, so that what the press starts still runs when it is listed.
        const moving = await toggle.evaluate((button: HTMLElement) => {
          button.click();
          return new Promise<string[]>((resolve) => {
            requestAnimationFrame(() =>
              resolve(
                document
                  .getAnimations()
                  .map((animation) => (animation as CSSTransition).transitionProperty)
                  .filter((property) => !/^(opacity|visibility)$|color$/.test(property)),
              ),
            );
          });
        });
        expect(moving, `nothing moves on the way to the ${form} form`).toEqual([]);
      }
    });
  });
});

test('the chart gives the figures of a day to a pointer and to the arrow keys', async ({
  page,
}) => {
  await open(page, '/dashboard');
  const chart = page.getByRole('application', { name: 'Revenue so far, day by day' });
  const figures = page.getByRole('tabpanel').getByRole('status');
  await expect(figures).toBeHidden();

  // It points at the middle of the thirty days.
  await chart.hover();
  await expect(figures).toHaveText(/^Jun 1\dBefore\$[\d,]+This time\$[\d,]+$/);
  await page.mouse.move(0, 0);
  await expect(figures).toBeHidden();

  await page.getByRole('link', { name: '90 days' }).focus();
  await page.keyboard.press('Tab');
  await expect(chart).toBeFocused();
  await expect(chart, 'the ring around it').not.toHaveCSS('box-shadow', 'none');
  await page.keyboard.press('ArrowRight');
  await expect(figures).toHaveText(/^Jun 2Before/);
});

test('the overview does not wait for the code of its chart', async ({ page }) => {
  let deliver = () => {};
  const delivered = new Promise<void>((resolve) => {
    deliver = resolve;
  });
  await page.route('**/_next/static/**/*.js', async (route) => {
    const response = await route.fetch();
    if ((await response.text()).includes('recharts-surface')) await delivered;
    await route.fulfill({ response });
  });
  await page.goto('/dashboard', { waitUntil: 'commit' });

  // Retried, since a press before hydration does nothing.
  await expect(async () => {
    await page.getByRole('tab', { name: /^Orders/ }).click();
    await expect(title(page)).toHaveText(/^Orders are up /, { timeout: 500 });
  }).toPass();

  const chart = page.getByRole('application', { name: 'Orders so far, day by day' });
  await expect(chart).toBeHidden();
  deliver();
  await expect(chart).toBeVisible();
});

test.describe('the orders', () => {
  test('one that waits is shipped, stays open and is taken back', async ({ page }) => {
    await open(page, '/dashboard/orders?status=to-ship');
    const waiting = Number.parseInt((await title(page).textContent())!, 10);
    const count = nav(page).getByRole('link', { name: /^Orders/ });
    await expect(count).toContainText(String(waiting));
    const customer = await row(page, 0).locator('[data-slot="item-title"]').first().textContent();
    const ship = page.getByRole('button', { name: 'Mark as shipped' });
    // Beside the list its first order is open already; a phone shows the one that is chosen.
    if (!(await ship.isVisible())) await row(page, 0).click();

    await ship.click();

    await expect(page.getByRole('heading', { name: `Shipped to ${customer}.` })).toBeVisible();
    await expect(count).toContainText(String(waiting - 1));

    await page.getByRole('button', { name: 'Not shipped yet' }).click();

    await expect(page.getByRole('heading', { name: new RegExp(`^${customer} `) })).toBeVisible();
    await expect(count).toContainText(String(waiting));
  });

  test('the list is where it was on the way back from an order', async ({ page }) => {
    await open(page, '/dashboard');
    await nav(page)
      .getByRole('link', { name: /^Orders/ })
      .click();
    await expect(title(page)).toHaveText(/orders are waiting to ship\.$/);
    await row(page, 30).scrollIntoViewIfNeeded();
    const top = await list(page).evaluate((el) => el.scrollTop);
    expect(top, 'the list must be scrolled for this to check anything').toBeGreaterThan(0);

    await row(page, 30).click();
    await expect(page).toHaveURL(/order=\d+$/);
    const back = page.getByRole('main').getByRole('link', { name: 'Orders', exact: true });
    if (await back.isVisible()) await back.click();
    else await page.goBack();

    await expect(page).toHaveURL(/\/dashboard\/orders$/);
    await expect(row(page, 30)).toBeFocused();
    expect(await list(page).evaluate((el) => el.scrollTop)).toBe(top);
    // The link in the page went back too, so one more step leads out of the orders.
    await page.goBack();
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test('the way back is short, however the order was found', async ({ page }) => {
    await open(page, '/dashboard/orders');
    const back = page.getByRole('main').getByRole('link', { name: 'Orders', exact: true });
    await page.getByRole('searchbox', { name: 'Search orders' }).fill('hana');
    await expect(page).toHaveURL(/\?q=hana$/);
    await page.getByRole('link', { name: 'Shipped', exact: true }).click();
    await expect(page).toHaveURL(/\?q=hana&status=shipped$/);
    await row(page, 3).click();
    await expect(page).toHaveURL(/order=\d+$/);
    test.skip(!(await back.isVisible()), 'only a phone needs a way back to the list');

    await back.click();
    await expect(page).toHaveURL(/\?q=hana&status=shipped$/);

    // It went back in the history, so forward leads to the order again.
    await page.goForward();
    await expect(page).toHaveURL(/order=\d+$/);
  });

  test('the list has the focus when the order that was left is gone from it', async ({ page }) => {
    await open(page, '/dashboard/orders?status=to-ship');
    await row(page, 2).click();
    await expect(page).toHaveURL(/order=\d+$/);
    const back = page.getByRole('main').getByRole('link', { name: 'Orders', exact: true });
    test.skip(!(await back.isVisible()), 'only a phone shows the order alone');
    await page.getByRole('button', { name: 'Mark as shipped' }).click();
    await expect(page.getByRole('heading', { name: /^Shipped to / })).toBeVisible();

    await back.click();

    await expect(list(page)).toBeFocused();
  });

  test('an address shows the order and where it is in the list', async ({ page }) => {
    await page.goto('/dashboard/orders');
    const href = (await row(page, 40).getAttribute('href'))!;

    await page.goto(href);

    await expect(page.getByRole('article', { name: /^Receipt of order \d+$/ })).toBeVisible();
    // A phone shows the order alone.
    if (!(await list(page).isVisible())) return;
    await expect(row(page, 40)).toHaveAttribute('aria-current', 'true');
    await expect(row(page, 40)).toBeInViewport();
  });

  test('a search is still there after a reload', async ({ page }) => {
    await open(page, '/dashboard/orders');
    const field = page.getByRole('searchbox', { name: 'Search orders' });

    // With the space at the end that a reader types before the next word.
    await field.pressSequentially('hana pen ');

    await expect(page).toHaveURL(/\/dashboard\/orders\?q=hana\+pen$/);
    await expect(title(page)).toHaveText(/ orders match “hana pen”\.$/);
    await expect(field).toHaveValue('hana pen ');
    await page.reload();
    await expect(field).toHaveValue('hana pen');
    await expect(title(page)).toHaveText(/ orders match “hana pen”\.$/);
  });
});

test.describe('the settings', () => {
  test('are on the receipt of every order', async ({ page }) => {
    await open(page, '/dashboard/settings');
    await page.getByRole('textbox', { name: 'Store name' }).fill('Paper Boat');

    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText(/^Saved\./)).toBeVisible();

    await page.goto('/dashboard/orders?order=2384');
    await expect(page.getByRole('article', { name: 'Receipt of order 2384' })).toContainText(
      'Paper Boat',
    );
  });

  test('can be saved after a try without a connection', async ({ page, context }) => {
    await open(page, '/dashboard/settings');
    const name = page.getByRole('textbox', { name: 'Store name' });
    const save = page.getByRole('button', { name: 'Save' });
    await name.fill('Paper Boat');

    await context.setOffline(true);
    await save.click();
    await expect(page.getByText('The settings could not be saved. Try again.')).toBeVisible();
    await expect(name).toHaveValue('Paper Boat');
    await expect(save).toBeFocused();

    await context.setOffline(false);
    await save.click();
    await expect(page.getByText(/^Saved\./)).toBeVisible();
  });
});

test('works in the oldest browsers that Next.js supports', async ({ page }) => {
  const errors: Error[] = [];
  page.on('pageerror', (error) => errors.push(error));
  // Safari 16.4 and Chrome 111 have none of these.
  await page.addInitScript(() => {
    Reflect.deleteProperty(Map, 'groupBy');
    Reflect.deleteProperty(Object, 'groupBy');
    Reflect.deleteProperty(Element.prototype, 'checkVisibility');
    Reflect.deleteProperty(URLSearchParams.prototype, 'size');
  });

  await open(page, '/dashboard/orders?q=hana');
  await row(page, 1).click();

  await expect(page).toHaveURL(/\?q=hana&order=\d+$/);
  await expect(page.getByRole('heading', { name: /Hana/ }).first()).toBeVisible();

  await open(page, '/dashboard');
  await expect(page.getByRole('application')).toBeVisible();
  expect(errors).toEqual([]);
});
