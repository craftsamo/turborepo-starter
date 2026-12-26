import { expect, type Page } from '@playwright/test';
import { connectWith, installWallets, metamask } from './standInWallet';
import { installWethBalances } from './standInWeth';

/** The wallet page with a wallet connected and its balances read, for the contrast and VRT specs. */
export const connectedWallet = {
  /** Runs before the page is opened. */
  setup: async (page: Page) => {
    await installWallets(page, [metamask]);
    await installWethBalances(page, [{ eth: '1234500000000000000', weth: '100000000000000' }]);
  },
  ready: async (page: Page) => {
    await connectWith(page);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('0.0001', { exact: true })).toBeVisible();
  },
};
