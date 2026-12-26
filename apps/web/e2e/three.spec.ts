import { expect, test, type Page } from '@playwright/test';

/**
 * The 3D workspace scene — what jsdom cannot run: WebGL drawing, hits on the
 * canvas and touch scrolling over it, plus the promise that no other route
 * downloads three.js.
 */

const ROUTE = '/showcase/three';

/**
 * Where a slab can be hit while the stack stands still, seen from the start:
 * `x` from the canvas center, `y` from its top, both in canvas heights (the
 * camera frames the scene by height, so this holds at every width).
 */
const SLAB_HIT = {
  'packages/ui': { x: -0.134, y: 0.413 },
  'packages/types': { x: -0.134, y: 0.547 },
} as const;

/** A point on the top slab, measured as in `SLAB_HIT`. */
const TOP_SLAB_PATCH = { x: 0.09, y: 0.25 } as const;

/** How far (px) a swipe or a wheel turn over the canvas asks the page to scroll. */
const SCROLL_DISTANCE = 250;
/** How far (px) the finger moves between two touch events. */
const SWIPE_STEP = 25;

/** Keeps the frame's rounded corners (px) out of a picture: the page around it blends into them. */
const PICTURE_INSET = 16;

/** How long a picture must stay the same to count as standing still. */
const STILL_MS = 500;

/** For the first frame: compiling shaders in software takes a while on a CI runner. */
const FIRST_FRAME_TIMEOUT = 15_000;

/** Text only the three.js bundle carries. */
const THREE_MARKER = 'WebGLRenderer';

const sceneCanvas = (page: Page) => page.locator('[data-slot="scene-frame"] canvas');
const screen = (page: Page) => page.locator('main[data-mode]');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const scrollTop = (page: Page) => screen(page).evaluate((el) => el.scrollTop);

const openScene = async (page: Page, reducedMotion: 'reduce' | 'no-preference' = 'reduce') => {
  await page.emulateMedia({ reducedMotion });
  await page.goto(ROUTE);
  await expect(page.locator('[data-drawn]')).toBeVisible({ timeout: FIRST_FRAME_TIMEOUT });
  // The placeholder fades out over the drawn scene.
  await expect(page.locator('[data-slot="scene-frame"] > :first-child')).toHaveCSS('opacity', '0');
};

/**
 * Clicks a button and takes the pointer off the content: a slab under it lights
 * up, which would change the picture whether or not the button did anything.
 */
const press = async (page: Page, name: string) => {
  await button(page, name).click();
  await page.mouse.move(0, 0);
};

const clickSlab = async (page: Page, path: keyof typeof SLAB_HIT) => {
  const canvas = sceneCanvas(page);
  const box = (await canvas.boundingBox())!;
  const { x, y } = SLAB_HIT[path];
  await canvas.click({ position: { x: box.width / 2 + x * box.height, y: y * box.height } });
};

/**
 * Pictures are taken from the top of the page. Clicking a control may scroll it,
 * and at another offset the canvas lands between other device pixels, so the
 * same scene would give a different picture.
 */
const scrollToTop = (page: Page) =>
  screen(page).evaluate((el) => el.scrollTo({ top: 0, behavior: 'instant' }));

const takePicture = async (page: Page) => {
  await scrollToTop(page);
  const { x, y, width, height } = (await sceneCanvas(page).boundingBox())!;
  return page.screenshot({
    clip: {
      x: x + PICTURE_INSET,
      y: y + PICTURE_INSET,
      width: width - 2 * PICTURE_INSET,
      height: height - 2 * PICTURE_INSET,
    },
  });
};

/**
 * A patch in the middle of the top slab. The rest of the canvas is transparent
 * and shows the page's own colors, which change with the theme by themselves.
 */
const takeTopSlabPatch = async (page: Page) => {
  await scrollToTop(page);
  const box = (await sceneCanvas(page).boundingBox())!;
  const x = box.x + box.width / 2 + TOP_SLAB_PATCH.x * box.height;
  const y = box.y + TOP_SLAB_PATCH.y * box.height;
  return page.screenshot({ clip: { x, y, width: 8, height: 8 } });
};

/**
 * Swipes up with one finger, event by event: Chromium's ready-made scroll
 * gesture (`Input.synthesizeScrollGesture`) does nothing headless on Linux.
 */
const swipeUp = async (page: Page, x: number, y: number) => {
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let moved = SWIPE_STEP; moved <= SCROLL_DISTANCE; moved += SWIPE_STEP) {
    const touchPoints = [{ x, y: y - moved }];
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};

const expectPictureToChange = async (page: Page, from: Buffer) => {
  await expect.poll(async () => (await takePicture(page)).equals(from)).toBe(false);
};

const expectStandingStill = async (page: Page) => {
  // Polled, since the frame that was due when the motion ended may still come.
  await expect
    .poll(
      async () => {
        const before = await takePicture(page);
        await page.waitForTimeout(STILL_MS);
        return (await takePicture(page)).equals(before);
      },
      { message: 'the picture stands still' },
    )
    .toBe(true);
};

test('shows the list selection in the scene and selects from it', async ({ page }) => {
  await openScene(page);

  const picture = await takePicture(page);
  await press(page, 'packages/constants');
  await expectPictureToChange(page, picture);

  await clickSlab(page, 'packages/ui');
  await expect(button(page, 'packages/ui')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('status')).toContainText('Shared interface primitives');
});

test('collapses the stack and expands it back', async ({ page }) => {
  await openScene(page);
  const expanded = await takePicture(page);

  await press(page, 'Collapse');
  await expectPictureToChange(page, expanded);

  await press(page, 'Expand');
  await expect.poll(async () => (await takePicture(page)).equals(expanded)).toBe(true);
});

test('turns by itself until paused', async ({ page }) => {
  await openScene(page, 'no-preference');

  const first = await takePicture(page);
  await expectPictureToChange(page, first);
  const second = await takePicture(page);
  await expectPictureToChange(page, second);

  await press(page, 'Pause');
  await expectStandingStill(page);
});

test('stands still with reduced motion until asked to rotate', async ({ page }) => {
  await openScene(page);
  await expectStandingStill(page);

  const picture = await takePicture(page);
  await press(page, 'Rotate');
  await expectPictureToChange(page, picture);
});

test('stops turning while it is dragged', async ({ page }) => {
  // With reduced motion the view does not glide on after a move, so only the
  // rotation could still change the picture.
  await openScene(page);
  await press(page, 'Rotate');
  await scrollToTop(page);
  const box = (await sceneCanvas(page).boundingBox())!;
  const y = box.y + 0.9 * box.height;

  await page.mouse.move(box.x + 0.3 * box.width, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 0.5 * box.width, y, { steps: 5 });
  await expectStandingStill(page);

  const picture = await takePicture(page);
  await page.mouse.up();
  await expectPictureToChange(page, picture);
});

test('recolors the slabs on a theme change', async ({ page }) => {
  await openScene(page);
  const patch = await takeTopSlabPatch(page);

  await press(page, 'Light theme, switch to dark');

  await expect.poll(async () => (await takeTopSlabPatch(page)).equals(patch)).toBe(false);
});

test('lets the Screen scroll from over the canvas', async ({ page, isMobile }) => {
  await openScene(page);
  const box = (await sceneCanvas(page).boundingBox())!;
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  expect(await scrollTop(page)).toBe(0);

  if (isMobile) {
    // OrbitControls sets `touch-action: none`, which `SceneCanvas` overrides;
    // only touch input is subject to it.
    await swipeUp(page, x, y);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, SCROLL_DISTANCE);
  }

  await expect.poll(() => scrollTop(page)).toBeGreaterThan(0);
});

test('keeps the list working without WebGL', async ({ page }) => {
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, options);
    } as typeof getContext;
  });
  await page.goto(ROUTE);

  await expect(
    page.getByText(
      'The 3D view is not available in this browser. Pick a layer from the list instead.',
    ),
  ).toBeVisible();

  await press(page, 'packages/types');
  await expect(button(page, 'packages/types')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Cross-package contracts')).toBeVisible();
  await expect(button(page, 'Collapse')).toHaveCount(0);
});

test('no other route downloads three.js', async ({ page }) => {
  const scripts: Promise<string>[] = [];
  page.on('response', (response) => {
    if (response.request().resourceType() === 'script') scripts.push(response.text());
  });
  const downloadsThree = async () =>
    (await Promise.all(scripts)).some((body) => body.includes(THREE_MARKER));

  for (const path of ['/', '/showcase/streaming']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await downloadsThree(), `${path} downloads three.js`).toBe(false);
  }

  const prefetch = page.waitForResponse((response) => new URL(response.url()).pathname === ROUTE);
  await page.goto('/showcase');
  await page.getByRole('link', { name: 'Open 3D workspace' }).scrollIntoViewIfNeeded();
  await prefetch;
  await page.waitForLoadState('networkidle');
  expect(await downloadsThree(), '/showcase downloads three.js').toBe(false);

  await page.goto(ROUTE);
  await expect(page.locator('[data-drawn]')).toBeVisible({ timeout: FIRST_FRAME_TIMEOUT });
  expect(await downloadsThree(), `the "${THREE_MARKER}" marker is stale`).toBe(true);
});

test('logs no errors while the scene is used', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  await openScene(page);

  // Waiting for each new picture makes sure the frame that could fail was drawn.
  let picture = await takePicture(page);
  await press(page, 'packages/constants');
  await expectPictureToChange(page, picture);

  const patch = await takeTopSlabPatch(page);
  await press(page, 'Light theme, switch to dark');
  await expect.poll(async () => (await takeTopSlabPatch(page)).equals(patch)).toBe(false);

  picture = await takePicture(page);
  await press(page, 'Collapse');
  await expectPictureToChange(page, picture);

  expect(errors).toEqual([]);
});
