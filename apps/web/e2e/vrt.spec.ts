import { expect, test, type Page } from '@playwright/test';
import { hasVrtBaselines, isVrtPlatform, isVrtUpdate, vrt } from '@workspace/playwright';
import { makeCompact, sidebarToggle } from './sidebar';

/**
 * Visual regression — pixel-level comparison against committed baselines for
 * every route × viewport project × color scheme. Catches what geometry
 * invariants cannot: colors, typography, spacing, borders, shadows, and
 * dark-mode rendering.
 *
 * Baselines live in `vrt.spec.ts-snapshots/` and are rendered on Linux (CI)
 * only — font rasterization differs per OS, so other platforms skip. When
 * screenshots change, the failing CI run uploads the new images; bring them
 * into the branch with `nps vrt.accept`, or render them before pushing with
 * `nps vrt.update` (Docker). To seed baselines without Docker, run the "Update
 * VRT baselines" workflow (workflow_dispatch), then `nps vrt.accept`.
 */

/** Opens the menu that the bar of a phone grows into; from sm up every item has a tab. */
const openMenu = async (page: Page) => {
  const menu = page.getByRole('button', { name: 'Menu' });
  test.skip(!(await menu.isVisible()), 'only a phone has the menu');
  // Retried, since a press before hydration does nothing.
  await expect(async () => {
    await menu.click();
    await expect(menu).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
  // Takes the pointer from the item it would light up.
  await page.mouse.move(0, 0);
};

/**
 * Waits for the arrow to the tabs that the top bar of the dashboard has no room for.
 * It comes with hydration, once the bar was measured.
 */
const topBarMeasured = async (page: Page) => {
  const bar = page.locator('[data-slot="toolbar"]');
  if (!(await bar.isVisible())) return;
  await expect(bar.locator('button[aria-hidden]').last()).toHaveCSS('opacity', '1');
};

/** Waits until the lines of the chart have come to their end, which a dot marks. */
const chartDrawn = (page: Page) =>
  expect(page.locator('[data-slot="chart"] .recharts-label-list circle')).toBeVisible();

const shots: ReadonlyArray<{
  path: string;
  slug: string;
  ready: (page: Page) => Promise<void>;
}> = [
  {
    path: '/',
    slug: 'home',
    ready: async (page) => {
      await expect(
        page.getByRole('heading', { name: 'Build from a stronger starting point.' }),
      ).toBeVisible();
    },
  },
  {
    path: '/showcase',
    slug: 'showcase',
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: 'Built to be touched.' })).toBeVisible();
    },
  },
  {
    path: '/showcase/streaming',
    slug: 'streaming',
    ready: async (page) => {
      // Wait for both Suspense boundaries to resolve so the capture is
      // deterministic (the payloads stream in after 800ms / 1800ms).
      await expect(page.getByText('Primary payload arrived')).toBeVisible();
      await expect(page.getByText('Secondary payload arrived')).toBeVisible();
    },
  },
  { path: '/showcase', slug: 'menu', ready: openMenu },
  {
    path: '/dashboard',
    slug: 'dashboard',
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: /^Revenue is / })).toBeVisible();
      await topBarMeasured(page);
      await chartDrawn(page);
    },
  },
  // With headings over its groups, a badge and who is signed in.
  { path: '/dashboard', slug: 'dashboard-menu', ready: openMenu },
  {
    path: '/dashboard',
    slug: 'dashboard-compact',
    ready: async (page) => {
      test.skip(!(await sidebarToggle(page).isVisible()), 'the sidebar shows only from lg up');
      await makeCompact(page);
      await chartDrawn(page);
      await page.mouse.move(0, 0);
    },
  },
  {
    path: '/dashboard/orders',
    slug: 'orders',
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: /waiting to ship\.$/ })).toBeVisible();
      await topBarMeasured(page);
    },
  },
  {
    path: '/dashboard/orders?order=2384',
    slug: 'order',
    ready: async (page) => {
      await expect(page.getByRole('article', { name: 'Receipt of order 2384' })).toBeVisible();
      test.skip(
        await page.getByRole('region', { name: 'Orders' }).isVisible(),
        'only a phone shows an order alone',
      );
    },
  },
  {
    path: '/dashboard/settings',
    slug: 'settings',
    ready: async (page) => {
      await expect(page.getByRole('article')).toBeVisible();
      await topBarMeasured(page);
    },
  },
];

test.describe('visual regression', () => {
  test.skip(!isVrtPlatform, 'VRT baselines are rendered on Linux (CI); skipped elsewhere.');
  test.skip(
    isVrtPlatform && !isVrtUpdate && !hasVrtBaselines(__filename),
    'No committed VRT baselines yet — run `nps vrt.update`, or the "Update VRT baselines" workflow and `nps vrt.accept`.',
  );

  for (const colorScheme of ['light', 'dark'] as const) {
    for (const { path, slug, ready } of shots) {
      test(`${slug} (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await ready(page);
        await vrt(page, `${slug}-${colorScheme}.png`);
      });
    }
  }
});
