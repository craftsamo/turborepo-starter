import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  expectExactlyOneVisible,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectScreenOwnsScroll,
  expectSectionsFillScreen,
} from '@workspace/playwright';
import { braveOnIphone } from './braveOnIphone';
import {
  ALICE,
  brave,
  installWallets,
  metamask,
  phantom,
  rabby,
  type StandIn,
} from './standInWallet';

/**
 * Layout invariants — geometry contracts that must hold on every route at
 * every viewport project. Functional specs (see showcase.spec.ts) prove the
 * app works; these prove it is not visually broken. They run in real Chromium,
 * so breakpoint, overflow, scroll-ownership, and chrome-overlap regressions
 * fail here even though jsdom unit tests cannot see them.
 */

const routes = [
  { path: '/', heading: 'Build from a stronger starting point.' },
  { path: '/showcase', heading: 'Built to be touched.' },
  { path: '/showcase/streaming', heading: 'Watch the server arrive in stages.' },
  { path: '/showcase/wallet', heading: 'Bring your own wallet.' },
] as const;

const toolbar = (page: Page) => page.locator('[data-slot="toolbar"]');
const toolbarNav = (page: Page) => toolbar(page).getByRole('navigation', { name: 'Primary' });
/** On a phone the bar with the tabs; from sm up only the tools, in the corner. */
const bottomBar = (page: Page) => page.locator('[data-slot="bottom-bar"]');
const bottomNav = (page: Page) => bottomBar(page).getByRole('navigation', { name: 'Primary' });
const menuButton = (page: Page) => page.getByRole('button', { name: 'Menu' });
const screen = (page: Page) => page.locator('main[data-mode]');

/**
 * Measures only once what slides or grows has settled. A press can cancel a
 * transition, and one transition can start another.
 */
const settle = (locator: Locator) =>
  locator.evaluate(async (el) => {
    const running = () => el.getAnimations({ subtree: true });
    while (running().length > 0) {
      await Promise.allSettled(running().map((animation) => animation.finished));
    }
  });

/** Opens the menu of a phone; retried, since a press before hydration does nothing. */
const openMenu = async (page: Page) => {
  await expect(async () => {
    await menuButton(page).click();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
  await settle(bottomBar(page));
};
const menuList = (page: Page) => page.getByRole('navigation', { name: 'Menu' });

/** Opens the wallet chooser of the wallet page, and returns it once it has zoomed in. */
const openWalletChooser = async (page: Page) => {
  const connect = page.getByRole('button', { name: 'Connect wallet', exact: true });
  await expect(connect).not.toHaveAttribute('aria-busy', 'true');
  await connect.click();
  const dialog = page.getByRole('dialog');
  await settle(dialog);
  return dialog;
};

/** Puts more tabs into the top bar than the app has, by copying its last one. */
const addTabs = (page: Page, count: number) =>
  toolbarNav(page)
    .getByRole('list')
    .evaluate((list, copies) => {
      const tab = list.lastElementChild!;
      for (let i = 0; i < copies; i += 1) list.append(tab.cloneNode(true));
    }, count);

/** Scrolls away from both ends of the page, where a floating bar always shows. */
const scrollToMiddle = (page: Page) =>
  screen(page).evaluate((el) =>
    el.scrollTo({ top: (el.scrollHeight - el.clientHeight) / 2, behavior: 'instant' }),
  );

for (const { path, heading } of routes) {
  test.describe(`layout invariants: ${path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    });

    test('never overflows horizontally', async ({ page }) => {
      await expectNoHorizontalOverflow(page);
    });

    test('shows the top bar and exactly one primary navigation', async ({ page }) => {
      await expect(toolbar(page)).toBeVisible();
      await expectExactlyOneVisible([toolbarNav(page), bottomNav(page)], 'Toolbar nav / BottomNav');
    });

    test('screen owns scrolling, not the window', async ({ page }) => {
      await expectScreenOwnsScroll(page);
    });

    test('chrome never covers content at either end of the scroll', async ({ page }) => {
      // Top: the (possibly floating) toolbar must not sit on the page heading.
      await expectNoOverlap(toolbar(page), page.getByRole('heading', { name: heading }), {
        label: 'Toolbar vs page heading',
      });

      // Bottom: after scrolling to the end, the (possibly floating) bottom bar,
      // or the tools it is from sm up, must not cover the last content. A page
      // ending in the shared Footer lets the footer take the clearance itself;
      // any other page relies on the Screen spacer.
      await screen(page).evaluate((el) => {
        el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
      });
      // The bar slides back in at the end of the page; measure it once its
      // transform transition has finished.
      await expect(bottomBar(page)).not.toHaveAttribute('data-hidden');
      await settle(bottomBar(page));

      const footer = screen(page).locator(':scope > [data-slot="footer"]:last-child');
      if ((await footer.count()) > 0) {
        await expectNoOverlap(bottomBar(page), footer.locator(':scope > :first-child'), {
          label: 'Bottom bar vs footer row',
        });
        const [footerBox, screenBox] = await Promise.all([
          footer.boundingBox(),
          screen(page).boundingBox(),
        ]);
        const emptyBand = screenBox!.y + screenBox!.height - (footerBox!.y + footerBox!.height);
        expect(
          Math.abs(emptyBand),
          `footer must reach the end of the scroll region (${Math.round(emptyBand)}px empty band)`,
        ).toBeLessThanOrEqual(1);
      } else {
        // The column of the last section; on a desktop the corner is beside it.
        const last = screen(page).locator(':scope > :last-child > :first-child');
        await expectNoOverlap(bottomBar(page), last, { label: 'Bottom bar vs last content' });
      }
    });
  });
}

test.describe('layout invariants: clearance', () => {
  test('leaves room for what lies over the end of the page, and no more', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: routes[0].heading })).toBeVisible();
    await settle(bottomBar(page));

    const { px, footprint, beside } = await bottomBar(page).evaluate((el) => {
      const probe = document.createElement('div');
      probe.style.height = 'var(--bottom-nav-clearance, 0px)';
      document.body.append(probe);
      const px = probe.getBoundingClientRect().height;
      probe.remove();
      const bar = el.getBoundingClientRect();
      const column = document.querySelector('[data-slot="footer"] > *')!.getBoundingClientRect();
      return { px, footprint: window.innerHeight - bar.top, beside: bar.left >= column.right };
    });
    if (beside) {
      expect(px, 'nothing lies over the page').toBe(0);
      return;
    }
    expect(px, `clearance ${px}px must cover ${footprint}px`).toBeGreaterThanOrEqual(footprint);
    expect(px - footprint, `clearance ${px}px over ${footprint}px`).toBeLessThanOrEqual(16);
  });

  test('a toast comes up clear of the bar and the tools', async ({ page }) => {
    await page.goto('/showcase');
    const toast = page.locator('[data-sonner-toast]');
    // Retried, since a press before hydration does nothing.
    await expect(async () => {
      await page.getByRole('button', { name: 'Increment' }).click();
      await expect(toast.first()).toBeVisible({ timeout: 500 });
    }).toPass();
    await screen(page).evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
    await expect(bottomBar(page)).not.toHaveAttribute('data-hidden');
    await settle(bottomBar(page));
    await settle(toast.first());

    await expectNoOverlap(toast.first(), bottomBar(page), { label: 'Toast vs bottom bar' });
  });
});

test.describe('layout invariants: snap mode', () => {
  test('showcase snap sections each fill the screen', async ({ page }) => {
    await page.goto('/showcase');
    await expect(page.getByRole('heading', { name: 'Built to be touched.' })).toBeVisible();
    await expectSectionsFillScreen(page);
  });

  test('a page opens at its top, however slowly its sections arrive', async ({ page }) => {
    await page.goto('/showcase');
    await expect(page.getByRole('heading', { name: 'Built to be touched.' })).toBeVisible();

    // On a slow connection the screen can be laid out before its first section is there.
    const top = await screen(page).evaluate(async (el) => {
      const painted = () =>
        new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
      const sections = [...el.children];
      el.replaceChildren();
      await painted();
      el.append(...sections);
      await painted();
      return el.scrollTop;
    });

    expect(top).toBe(0);
  });
});

test.describe('layout invariants: wallet chooser', () => {
  test('scrolls inside the viewport when its wallets do not fit', async ({ page }) => {
    // A phone held sideways, with more wallets than it has room for.
    const viewport = { width: 667, height: 375 };
    const others = Array.from({ length: 5 }, (_, index) => ({
      name: `Wallet ${index}`,
      rdns: `com.example.wallet${index}`,
      account: ALICE,
    }));
    await page.setViewportSize(viewport);
    await installWallets(page, [metamask, phantom, rabby, ...others]);
    await page.goto('/showcase/wallet');

    const dialog = await openWalletChooser(page);
    const box = (await dialog.boundingBox())!;
    expect(box.x, 'dialog left edge').toBeGreaterThanOrEqual(0);
    expect(box.y, 'dialog top edge').toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, 'dialog right edge').toBeLessThanOrEqual(viewport.width);
    expect(box.y + box.height, 'dialog bottom edge').toBeLessThanOrEqual(viewport.height);
    expect(
      await dialog.evaluate((el) => el.scrollHeight - el.clientHeight),
      'the wallets must overflow the dialog for this test to check anything',
    ).toBeGreaterThan(0);

    const last = dialog.getByRole('listitem').getByRole('button').last();
    await last.scrollIntoViewIfNeeded();
    const lastBox = (await last.boundingBox())!;
    expect(lastBox.y, 'last button top inside the dialog').toBeGreaterThanOrEqual(box.y);
    expect(lastBox.y + lastBox.height, 'last button bottom inside the dialog').toBeLessThanOrEqual(
      box.y + box.height,
    );
  });
});

test.describe('layout invariants: wallet apps in Brave on an iPhone', () => {
  interface Place {
    place: string;
    /** The wallets in the browser. */
    wallets: StandIn[];
    /** Returns what the rows are in, which must not scroll sideways. */
    open: (page: Page) => Promise<Locator>;
  }
  const places: Place[] = [
    { place: 'the page', wallets: [], open: async (page) => screen(page) },
    { place: 'the chooser', wallets: [brave], open: openWalletChooser },
  ];
  const appLink = (within: Page | Locator) => within.getByRole('link', { name: /^Open in / });
  const downloadLink = (row: Locator) => row.getByRole('link', { name: /^Get / });
  const sidewaysOverflow = (locator: Locator) =>
    locator.evaluate((el) => el.scrollWidth - el.clientWidth);

  /** Opens the place on a screen this wide, and returns it with the row of each wallet app. */
  const openRows = async (page: Page, width: number, { wallets, open }: Place) => {
    await page.setViewportSize({ width, height: 812 });
    await braveOnIphone.setup(page);
    await installWallets(page, wallets);
    await page.goto('/showcase/wallet');
    const region = await open(page);
    await braveOnIphone.ready(page);
    const rows = region.getByRole('listitem').filter({ has: appLink(page) });
    await expect(rows).toHaveCount(3);
    return { region, rows: await rows.all() };
  };

  for (const place of places) {
    for (const width of [320, 375]) {
      test(`nothing sticks out of ${place.place} on a ${width}px screen`, async ({ page }) => {
        const { region, rows } = await openRows(page, width, place);

        await expectNoHorizontalOverflow(page);
        expect(
          await sidewaysOverflow(region),
          `${place.place} must not scroll sideways`,
        ).toBeLessThanOrEqual(0);
        for (const [index, row] of rows.entries()) {
          await expectNoOverlap(appLink(row), downloadLink(row), {
            label: `App link vs download link of row ${index}`,
          });
          for (const link of [appLink(row), downloadLink(row)]) {
            expect(
              await sidewaysOverflow(link),
              `the text of a link in row ${index} must fit in it`,
            ).toBeLessThanOrEqual(0);
          }
        }
      });
    }

    test(`keeps the download links beside the app links in ${place.place} on a 375px screen`, async ({
      page,
    }) => {
      const { rows } = await openRows(page, 375, place);

      for (const [index, row] of rows.entries()) {
        const app = (await appLink(row).boundingBox())!;
        const download = (await downloadLink(row).boundingBox())!;
        expect(
          Math.abs(download.y - app.y),
          `the download link of row ${index} must be on the line of the app link`,
        ).toBeLessThanOrEqual(1);
        expect(
          download.x,
          `the download link of row ${index} must be to the right of the app link`,
        ).toBeGreaterThanOrEqual(app.x + app.width);
      }
    });
  }
});

test.describe('layout invariants: floating bottom bar', () => {
  test('lets presses through to the page beside its buttons', async ({ page }) => {
    await page.goto('/showcase');
    await expect(page.getByRole('heading', { name: routes[1].heading })).toBeVisible();
    test.skip(!(await bottomNav(page).isVisible()), 'only a phone has the bar');
    const box = (await bottomBar(page).boundingBox())!;

    // The buttons stand above the tabs at the right end; the rest of that line is empty.
    const hitsPage = await page.evaluate(
      ([x, y]) => !!document.elementFromPoint(x!, y!)?.closest('main'),
      [box.x + 20, box.y + 20],
    );
    expect(hitsPage, 'the empty line above the bar must not take presses').toBe(true);
  });

  test('stays on screen while focus is inside it', async ({ page }) => {
    // The showcase is long enough on mobile to scroll away from both ends.
    await page.goto('/showcase');
    await expect(page.getByRole('heading', { name: routes[1].heading })).toBeVisible();
    test.skip(!(await bottomNav(page).isVisible()), 'only a phone has the bar');
    const bar = bottomBar(page);

    // Step one snap section at a time.
    const scrollToSection = (index: number) =>
      screen(page).evaluate(
        (el, i) => el.scrollTo({ top: el.clientHeight * i, behavior: 'instant' }),
        index,
      );
    // Retry until hydration has attached the scroll listener.
    await expect(async () => {
      await scrollToSection(0);
      await scrollToSection(1);
      await expect(bar).toHaveAttribute('data-hidden', 'true', { timeout: 500 });
    }).toPass();

    // Focus reveals the bar; scrolling on must not move the focused tab away.
    await bar.getByRole('link').first().focus();
    await scrollToSection(2);
    await expect(bar).toHaveAttribute('data-hidden', 'true');
    await settle(bar);
    const box = await bar.boundingBox();
    expect(box!.y + box!.height, 'focused bar must stay inside the viewport').toBeLessThanOrEqual(
      page.viewportSize()!.height,
    );
  });

  test('grows into a menu that the screen has room for', async ({ page }) => {
    await page.goto('/showcase');
    test.skip(!(await menuButton(page).isVisible()), 'only a phone has the menu');
    const closed = (await bottomNav(page).boundingBox())!;

    await openMenu(page);

    const menu = (await page.locator('[data-slot="bottom-menu"]').boundingBox())!;
    expect(menu.x, 'left edge of the bar').toBeCloseTo(closed.x, 0);
    expect(menu.width, 'width of the bar').toBeCloseTo(closed.width, 0);
    expect(menu.y + menu.height, 'bottom edge of the bar').toBeCloseTo(closed.y + closed.height, 0);
    expect(menu.y, 'top edge').toBeGreaterThanOrEqual(0);
    // The button that opened it is the × in its lower right corner.
    const button = (await menuButton(page).boundingBox())!;
    expect(menu.x + menu.width - (button.x + button.width), 'gap to the right').toBeCloseTo(12, 0);
    expect(menu.y + menu.height - (button.y + button.height), 'gap below').toBeCloseTo(12, 0);
    for (const row of await menuList(page).getByRole('link').all()) {
      await expectNoOverlap(row, menuButton(page), { label: 'Item vs the closing button' });
    }
  });

  test('scrolls its menu to the last item on a screen too low for it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 260 });
    await page.goto('/showcase');
    await openMenu(page);
    const menu = (await page.locator('[data-slot="bottom-menu"]').boundingBox())!;
    expect(menu.y, 'top edge of the menu').toBeGreaterThanOrEqual(0);

    const last = menuList(page).getByRole('link').last();
    const canBePressed = () =>
      last.evaluate((el) => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
      });
    expect(await canBePressed(), 'the list must overflow for this to check anything').toBe(false);
    await last.scrollIntoViewIfNeeded();
    expect(await canBePressed(), 'the last item').toBe(true);
  });
});

test.describe('layout invariants: tabs of the top bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/showcase');
    test.skip(!(await toolbarNav(page).isVisible()), 'below sm the tabs are at the bottom');
  });

  test('scrolls to the tabs it has no room for', async ({ page }) => {
    await addTabs(page, 12);
    const row = toolbar(page).locator('[data-slot="tab-row"]');
    const last = toolbarNav(page).getByRole('listitem').last();
    const isInSight = async () => {
      const [rowBox, box] = await Promise.all([row.boundingBox(), last.boundingBox()]);
      return box!.x >= rowBox!.x && box!.x + box!.width <= rowBox!.x + rowBox!.width + 1;
    };
    expect(await isInSight()).toBe(false);

    // The arrow is there for as long as there is more behind it.
    const arrow = toolbar(page).locator('button[aria-hidden]').last();
    await expect(async () => {
      if (!(await isInSight())) await arrow.click({ timeout: 500 });
      expect(await isInSight()).toBe(true);
    }).toPass();

    await expect(arrow).toHaveCSS('opacity', '0');
  });
});

test.describe('layout invariants: floating top bar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/showcase');
    test.skip(!(await toolbarNav(page).isVisible()), 'below sm the top bar is docked');
  });

  test('is in the middle, and no wider than the column of the page', async ({ page }) => {
    const { width } = page.viewportSize()!;
    // The content is the capsule; the header around it lets presses through.
    const bar = (await toolbar(page).locator(':scope > *').boundingBox())!;
    expect(bar.x + bar.width / 2, 'middle').toBeCloseTo(width / 2, 0);
    expect(bar.y, 'below the edge').toBeGreaterThan(0);

    // As many tabs as a large project could have.
    await addTabs(page, 12);

    const wide = (await toolbar(page).locator(':scope > *').boundingBox())!;
    expect(wide.width, 'it grew').toBeGreaterThan(bar.width);
    expect(wide.x, 'left edge').toBeGreaterThanOrEqual(0);
    expect(wide.x + wide.width, 'right edge').toBeLessThanOrEqual(width);
    expect(wide.width, 'the column and its own padding').toBeLessThanOrEqual(1088);
    await expectNoHorizontalOverflow(page);
  });

  test('leaves a page the room to begin right below it', async ({ page }) => {
    await page.goto('/');
    const bar = (await toolbar(page).locator(':scope > *').boundingBox())!;
    const first = (await screen(page).locator(':scope > :first-child').boundingBox())!;

    expect(first.y - (bar.y + bar.height), 'gap to the first section').toBeCloseTo(0, 0);
  });

  test('slides away on the way down, and the tools stay in the corner', async ({ page }) => {
    const tools = bottomBar(page);
    const [barBox, toolsBox] = await Promise.all([
      toolbar(page).boundingBox(),
      tools.boundingBox(),
    ]);

    // Retry until hydration has attached the scroll listener.
    await expect(async () => {
      await screen(page).evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
      await scrollToMiddle(page);
      await expect(toolbar(page)).toHaveAttribute('data-hidden', 'true', { timeout: 500 });
    }).toPass();
    await settle(toolbar(page));
    const away = (await toolbar(page).boundingBox())!;
    expect(away.y + away.height, 'nothing of the bar is left').toBeLessThanOrEqual(0);
    expect(await tools.boundingBox(), 'the tools').toEqual(toolsBox);

    // Focus brings it back, and it stays while the page scrolls on.
    await toolbar(page).getByRole('link').first().focus();
    await settle(toolbar(page));
    expect(await toolbar(page).boundingBox(), 'the bar is back').toEqual(barBox);
  });
});
