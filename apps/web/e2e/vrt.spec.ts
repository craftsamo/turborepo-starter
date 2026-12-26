import { expect, test, type Page } from '@playwright/test';
import { hasVrtBaselines, isVrtPlatform, isVrtUpdate, vrt } from '@workspace/playwright';
import { connectedWallet } from './connectedWallet';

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

const shots: ReadonlyArray<{
  path: string;
  slug: string;
  /** Runs before the page is opened. */
  setup?: (page: Page) => Promise<void>;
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
  {
    // On a phone the bar grows into it; from sm up every item has a tab.
    path: '/showcase',
    slug: 'menu',
    ready: async (page) => {
      const menu = page.getByRole('button', { name: 'Menu' });
      test.skip(!(await menu.isVisible()), 'only a phone has the menu');
      // Retried, since a press before hydration does nothing.
      await expect(async () => {
        await menu.click();
        await expect(menu).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
      }).toPass();
      // Takes the pointer from the item it would light up.
      await page.mouse.move(0, 0);
    },
  },
  {
    path: '/showcase/wallet',
    slug: 'wallet',
    ready: async (page) => {
      await expect(page.getByRole('heading', { name: 'Bring your own wallet.' })).toBeVisible();
      // Detection of the browser's wallets has ended once this shows.
      await expect(page.getByText('No wallet found')).toBeVisible();
    },
  },
  {
    path: '/showcase/wallet',
    slug: 'wallet-connected',
    ...connectedWallet,
  },
];

test.describe('visual regression', () => {
  test.skip(!isVrtPlatform, 'VRT baselines are rendered on Linux (CI); skipped elsewhere.');
  test.skip(
    isVrtPlatform && !isVrtUpdate && !hasVrtBaselines(__filename),
    'No committed VRT baselines yet — run `nps vrt.update`, or the "Update VRT baselines" workflow and `nps vrt.accept`.',
  );

  for (const colorScheme of ['light', 'dark'] as const) {
    for (const { path, slug, setup, ready } of shots) {
      test(`${slug} (${colorScheme})`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await setup?.(page);
        await page.goto(path);
        await ready(page);
        await vrt(page, `${slug}-${colorScheme}.png`);
      });
    }
  }
});
