import { expect, type Page } from '@playwright/test';

/** The user agent of Safari on an iPhone, which Brave on iOS also sends to some sites. */
export const IPHONE_USER_AGENT =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

/**
 * The wallet page as Brave on an iPhone shows it without a wallet, for the wallet, layout and
 * contrast specs.
 */
export const braveOnIphone = {
  /**
   * Runs before the page is opened. Set in the page and not with `test.use`, so that it works in
   * every viewport project and in a list of routes.
   */
  setup: async (page: Page) => {
    await page.addInitScript((userAgent) => {
      Object.defineProperties(navigator, {
        userAgent: { get: () => userAgent },
        brave: { value: { isBrave: async () => true } },
      });
    }, IPHONE_USER_AGENT);
  },
  ready: async (page: Page) => {
    await expect(page.getByText('Your browser asks before it switches to the app.')).toBeVisible();
  },
};
