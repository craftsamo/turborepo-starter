import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  expectExactlyOneVisible,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectScreenOwnsScroll,
  expectSectionsFillScreen,
} from '@workspace/playwright';
import { makeCompact, sidebarToggle } from './sidebar';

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

/** The list of the orders and the one that is open beside it. */
const orderScreens = [
  '[data-mode][aria-label="Orders"]',
  '[data-mode][aria-labelledby="order"]',
] as const;

/**
 * The dashboard has all its items in a sidebar from lg up, wide or compact, and no
 * top bar on a phone.
 */
const dashboardRoutes = [
  { path: '/dashboard', heading: /^Revenue is /, screens: ['main[data-mode]'] },
  {
    path: '/dashboard/orders',
    heading: /orders are waiting to ship\.$/,
    screens: orderScreens,
  },
  {
    path: '/dashboard/orders?order=2384',
    heading: /^Elena Moreau has waited /,
    screens: orderScreens,
  },
  {
    path: '/dashboard/settings',
    heading: 'What customers read on their receipt.',
    screens: ['main[data-mode]'],
  },
] as const;

const sidebar = (page: Page) => page.locator('[data-slot="sidebar-container"]');

/** What is too wide for a screen makes it scroll sideways, and the document does not notice. */
const expectNoSidewaysScroll = async (region: Locator) => {
  const excess = await region.evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(excess, 'the screen must not scroll sideways').toBeLessThanOrEqual(0);
};

for (const { path, heading, screens } of dashboardRoutes) {
  test.describe(`layout invariants: ${path}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    });

    test('never overflows horizontally, and only its screens scroll', async ({ page }) => {
      await expectNoHorizontalOverflow(page);
      for (const selector of screens) {
        await expectScreenOwnsScroll(page, selector);
        await expectNoSidewaysScroll(page.locator(selector));
      }
    });

    test('shows one form of the navigation, clear of the heading', async ({ page }) => {
      const forms = [sidebar(page), toolbar(page), bottomNav(page)];
      await expectExactlyOneVisible(forms, 'sidebar / top bar / tabs of a phone');
      for (const form of forms) {
        if (!(await form.isVisible())) continue;
        await expectNoOverlap(form, page.getByRole('heading', { name: heading }), {
          label: 'Navigation vs heading',
        });
      }
    });

    test('nothing lies over the end of a screen', async ({ page }) => {
      for (const selector of screens) {
        const region = page.locator(selector);
        if (!(await region.isVisible())) continue;
        await region.evaluate((el) => {
          el.scrollTo({ top: el.scrollHeight, behavior: 'instant' });
        });
        await expect(bottomBar(page)).not.toHaveAttribute('data-hidden');
        await settle(bottomBar(page));

        await expectNoOverlap(bottomBar(page), region.locator(':scope > * > :last-child'), {
          label: `Bottom bar vs the end of ${selector}`,
        });
      }
    });
  });
}

test.describe('layout invariants: orders', () => {
  const list = (page: Page) => page.getByRole('region', { name: 'Orders' });

  test('stand beside the one that is open, or make way for it on a phone', async ({ page }) => {
    await page.goto('/dashboard/orders?order=2384');
    const order = page.getByRole('region', { name: /^Elena Moreau has waited / });
    await expect(order).toBeVisible();
    const { width, height } = page.viewportSize()!;
    const right = (await order.boundingBox())!;
    expect(right.x + right.width, 'right edge of the order').toBeCloseTo(width, 0);
    if (width < 768) {
      await expect(list(page)).toBeHidden();
      expect(right.x, 'left edge of the order').toBe(0);
      return;
    }

    const left = (await list(page).boundingBox())!;
    expect(left.x + left.width, 'the order begins where the list ends').toBeCloseTo(right.x, 0);
    expect([left.height, right.height], 'both are as high as the screen').toEqual([height, height]);
    const receipt = page.getByRole('article');
    const before = await receipt.boundingBox();
    await list(page).evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));
    expect(await receipt.boundingBox(), 'each scrolls on its own').toEqual(before);
  });

  test('take the floating bar away on the way down their list', async ({ page }) => {
    await page.goto('/dashboard/orders');
    test.skip(await sidebar(page).isVisible(), 'a sidebar stays where it is');
    const isPhone = await bottomNav(page).isVisible();
    const bar = isPhone ? bottomBar(page) : toolbar(page);

    // Retry until hydration has attached the scroll listener.
    await expect(async () => {
      for (const top of [0, 900]) {
        await list(page).evaluate((el, y) => el.scrollTo({ top: y, behavior: 'instant' }), top);
      }
      await expect(bar).toHaveAttribute('data-hidden', 'true', { timeout: 500 });
    }).toPass();

    // An order that takes the place of the list has not been scrolled yet.
    if (!isPhone) return;
    await list(page).getByRole('listitem').nth(15).getByRole('link').click();
    await expect(list(page)).toBeHidden();
    await expect(bar).not.toHaveAttribute('data-hidden');
  });
});

test.describe('layout invariants: what a reader changes', () => {
  test('a name without a space breaks on the receipt instead of widening the page', async ({
    page,
  }) => {
    await page.goto('/dashboard/settings');
    const name = page.getByRole('textbox', { name: 'Store name' });
    // Retried from the start, since what is typed before hydration does not reach the receipt.
    await expect(async () => {
      await name.fill('');
      await name.fill('W'.repeat(30));
      await expect(page.getByRole('article')).toContainText('WWW', { timeout: 500 });
    }).toPass();

    await expectNoSidewaysScroll(screen(page));
  });

  test('the filters wrap when the text is too large for one line', async ({ page }) => {
    await page.goto('/dashboard/orders');
    const list = page.getByRole('region', { name: 'Orders' });
    await expect(list).toBeVisible();

    await page.addStyleTag({ content: 'html { font-size: 200% }' });

    await expectNoSidewaysScroll(list);
  });
});

test.describe('layout invariants: sidebar', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
    test.skip(!(await sidebar(page).isVisible()), 'the sidebar shows only from lg up');
  });

  test('gets compact without moving an icon, and gives its room to the page', async ({ page }) => {
    const measure = async () => {
      const { x, width } = (await screen(page).boundingBox())!;
      const icons = await sidebar(page)
        .locator(
          '[data-slot="sidebar-header"] img, nav a > svg:first-child, [data-slot="sidebar-footer"] button > svg',
        )
        .evaluateAll((all) => all.map((icon) => icon.getBoundingClientRect().toJSON()));
      const panel = (await sidebar(page).locator('[data-slot="sidebar-inner"]').boundingBox())!;
      const button = (await sidebarToggle(page).boundingBox())!;
      return { x, end: x + width, icons, edge: panel.x + panel.width, button };
    };
    const wide = await measure();
    expect(wide.icons.length, 'icons there are to compare').toBeGreaterThan(5);

    await makeCompact(page);
    await settle(page.locator('[data-slot="sidebar-wrapper"]'));

    const compact = await measure();
    expect(compact.icons, 'the logo and every icon are where they were').toEqual(wide.icons);
    await expect(sidebar(page).getByRole('link', { name: /Turborepo Starter/ })).toBeVisible();
    expect(wide.button.x + wide.button.width, 'its button was inside').toBeLessThan(wide.edge);
    expect(compact.button.x, 'and is beside it now').toBeGreaterThan(compact.edge);
    expect(compact.end, 'the right edge of the page').toBe(wide.end);
    expect(compact.x, 'the left edge of the page').toBeLessThan(80);
    await expectNoHorizontalOverflow(page);
    await expectNoOverlap(sidebar(page), page.getByRole('heading', { level: 1 }), {
      label: 'Compact sidebar vs page heading',
    });
  });

  test('has a line in place of each heading while it is compact', async ({ page }) => {
    const nav = sidebar(page).getByRole('navigation');
    const groups = await nav.getByRole('list').count();
    // Seen or not, since a line in a heading that fades would be there all the same.
    const count = (selector: string) =>
      nav
        .locator(selector)
        .evaluateAll(
          (all) =>
            all.filter(
              (el) =>
                el.getBoundingClientRect().width > 0 &&
                el.checkVisibility({ opacityProperty: true }),
            ).length,
        );
    const look = async () => ({
      headings: await count('[data-slot="sidebar-group-label"] > span'),
      lines: await count('[data-slot="sidebar-separator"]'),
    });
    expect(await look()).toEqual({ headings: groups, lines: 0 });

    await makeCompact(page);
    await settle(page.locator('[data-slot="sidebar-wrapper"]'));
    expect(await look()).toEqual({ headings: 0, lines: groups });

    await sidebarToggle(page).click();
    await settle(page.locator('[data-slot="sidebar-wrapper"]'));
    expect(await look()).toEqual({ headings: groups, lines: 0 });
  });

  test('cuts a long name of the app off before its button', async ({ page }) => {
    const brand = sidebar(page).locator('[data-slot="sidebar-header"] a');

    await brand.locator('p').evaluate((name) => {
      name.textContent = 'A name that is longer than the sidebar is wide';
    });

    await expectNoOverlap(brand, sidebarToggle(page), { label: 'Name of the app vs button' });
  });

  test('puts its button into the margin of a page, clear of what scrolls by', async ({ page }) => {
    // As narrow as a screen with a sidebar gets.
    await page.setViewportSize({ width: 1024, height: 720 });
    await makeCompact(page);

    for (const { path, heading } of dashboardRoutes) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
      const button = (await sidebarToggle(page).boundingBox())!;
      const left = await page
        .getByRole('main')
        .locator('a, button, input, textarea, h1, h2, p')
        .evaluateAll((all) =>
          Math.min(
            ...all
              .map((el) => el.getBoundingClientRect())
              .filter(({ width }) => width > 0)
              .map((box) => box.left),
          ),
        );
      expect(left, path).toBeGreaterThanOrEqual(button.x + button.width);
    }
  });

  test('leaves no room for the bars it replaces', async ({ page }) => {
    const column = (await screen(page).locator(':scope > *').boundingBox())!;
    const height = await screen(page).evaluate((el) => el.scrollHeight);
    expect(column.y, 'the page begins at the top of the window').toBe(0);
    expect(height, 'nothing comes after its content').toBe(Math.round(column.height));
  });

  for (const form of ['wide', 'compact']) {
    test(`scrolls to its last item on a screen too low for it (${form})`, async ({ page }) => {
      if (form === 'compact') await makeCompact(page);
      await page.setViewportSize({ width: 1280, height: 320 });
      const last = sidebar(page).getByRole('navigation').getByRole('link').last();
      const canBePressed = () =>
        last.evaluate((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return el.contains(document.elementFromPoint(x + width / 2, y + height / 2));
        });
      expect(await canBePressed(), 'the list must overflow for this to check anything').toBe(false);

      // By the wheel, since a script also scrolls what a person cannot.
      await sidebar(page).getByRole('navigation').hover();
      await page.mouse.wheel(0, 1_000);

      await expect.poll(canBePressed, 'the last item').toBe(true);
      const theme = sidebar(page).getByRole('button', { name: 'Light theme, switch to dark' });
      await expect(theme, 'its foot').toBeInViewport({ ratio: 1 });
    });
  }
});
