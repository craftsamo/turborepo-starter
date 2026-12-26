import { expect, type Locator } from '@playwright/test';

/** What the specs share to open the menu and the stowed tools of the navigation. */

/**
 * Presses the button until what it opens is out; retried, since a press before
 * hydration does nothing. An open one is left alone, as a press would close it.
 */
export const expand = async (button: Locator) => {
  await expect(async () => {
    if ((await button.getAttribute('aria-expanded')) !== 'true') await button.click();
    await expect(button).toHaveAttribute('aria-expanded', 'true', { timeout: 500 });
  }).toPass();
};

/**
 * Measures only once what slides or grows has settled. A press can cancel a
 * transition, and one transition can start another.
 */
export const settle = (locator: Locator) =>
  locator.evaluate(async (el) => {
    const running = () => el.getAnimations({ subtree: true });
    while (running().length > 0) {
      await Promise.allSettled(running().map((animation) => animation.finished));
    }
  });
