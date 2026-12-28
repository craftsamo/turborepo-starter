import { expect, test, type Page } from '@playwright/test';
import { braveOnIphone, IPHONE_USER_AGENT } from './braveOnIphone';
import {
  ALICE,
  asked,
  BOB,
  connectWith,
  installWallets,
  metamask,
  phantom,
  rabby,
  setAccounts,
  type StandIn,
} from './standInWallet';

/**
 * The wallet connection, against stand-in injected wallets (see standInWallet.ts). Nothing here
 * depends on the viewport: layout is covered by layout.spec.ts and vrt.spec.ts.
 */

const PATH = '/showcase/wallet';
const ALICE_SHORT = '0xf39F…2266';
const BOB_SHORT = '0x7099…79C8';
const DOWNLOAD_LINKS = {
  'Get MetaMask': 'https://metamask.com/download',
  'Get Phantom': 'https://phantom.com/download',
  'Get Rabby Wallet': 'https://rabby.io/',
};

const IPHONE = {
  userAgent: IPHONE_USER_AGENT,
  isMobile: true,
  hasTouch: true,
};
const PC = {
  userAgent:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  isMobile: false,
  hasTouch: false,
};

const open = async (page: Page, wallets: StandIn[]) => {
  await installWallets(page, wallets);
  await page.goto(PATH);
};

const connectButton = (page: Page) =>
  page.getByRole('button', { name: 'Connect wallet', exact: true });
const prompt = (page: Page) => page.getByText('Connect your wallet to continue.');
const connected = (page: Page) => page.getByText('Connected with MetaMask', { exact: true });
const address = (page: Page, short: string) => page.getByText(short, { exact: true });

/** The button answers only once the page has finished looking for wallets. */
const ready = (page: Page) => expect(connectButton(page)).not.toHaveAttribute('aria-busy', 'true');

const openChooser = async (page: Page) => {
  await ready(page);
  await connectButton(page).click();
  return page.getByRole('dialog');
};

const requests = async (page: Page, method: string) =>
  (await asked(page)).filter((request) => request.method === method);

const expectLinks = async (page: Page, hrefs: object) => {
  for (const [name, href] of Object.entries(hrefs)) {
    await expect(page.getByRole('link', { name })).toHaveAttribute('href', href);
  }
};

const copyButton = (page: Page) => page.getByRole('button', { name: "Copy this page's URL" });

/** The open page's URL, and the parts of it that the app links carry. */
const currentUrlParts = (page: Page) => {
  const pageUrl = page.url();
  const { host, origin } = new URL(pageUrl);
  return { pageUrl, url: encodeURIComponent(pageUrl), host, origin };
};

test.describe('on a phone', () => {
  test.use(IPHONE);

  test('offers to open the page in a wallet app without one', async ({ page, context }) => {
    await open(page, []);
    const { pageUrl, url, host, origin } = currentUrlParts(page);

    await expectLinks(page, {
      'Open in MetaMask': `https://link.metamask.io/dapp/${host}${PATH}`,
      'Open in Phantom': `https://phantom.com/ul/browse/${url}?ref=${encodeURIComponent(origin)}`,
      'Open in Rabby Wallet': `https://go.rabby.io/mobile/?_cmd=open-dapp&dapp=${url}`,
    });

    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await copyButton(page).click();

    await expect(page.getByText('URL copied', { exact: true }).first()).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(pageUrl);
  });
});

test.describe('in Brave on an iPhone', () => {
  test("links to each wallet app's URL scheme, with its download page", async ({ page }) => {
    await braveOnIphone.setup(page);
    await open(page, []);
    await braveOnIphone.ready(page);
    const { url, host, origin } = currentUrlParts(page);

    await expectLinks(page, {
      'Open in MetaMask': `metamask://dapp/${host}${PATH}`,
      'Open in Phantom': `phantom://browse/${url}?ref=${encodeURIComponent(origin)}`,
      'Open in Rabby Wallet': `rabbygo://go.rabby.io/mobile/?_cmd=open-dapp&dapp=${url}`,
      ...DOWNLOAD_LINKS,
    });
  });
});

test.describe('on a PC', () => {
  test.use(PC);

  test('says there is no wallet and links to the download pages', async ({ page }) => {
    await open(page, []);

    await expect(page.getByText('No wallet found')).toBeVisible();
    await expect(connectButton(page)).toHaveCount(0);
    await expectLinks(page, DOWNLOAD_LINKS);
    await expect(copyButton(page)).toHaveCount(0);
  });
});

test.describe('connecting', () => {
  test('connects the only wallet', async ({ page }) => {
    await open(page, [metamask]);

    await connectWith(page);

    await expect(connected(page)).toBeVisible();
    await expect(address(page, ALICE_SHORT)).toBeVisible();
    await expect(page.getByTitle(ALICE)).toBeVisible();
  });

  test('lets the user choose between wallets', async ({ page }) => {
    await open(page, [metamask, phantom, rabby]);
    const dialog = await openChooser(page);

    // Known wallets show the bundled icon, even though the stand-ins announce a data URI.
    for (const [name, icon] of [
      ['MetaMask', 'metamask'],
      ['Phantom', 'phantom'],
      ['Rabby Wallet', 'rabby'],
    ]) {
      await expect(
        dialog.getByRole('button', { name }).locator(`img[src$="/wallets/${icon}.svg"]`),
      ).toHaveCount(1);
    }
    await dialog.getByRole('button', { name: 'Phantom' }).click();

    await expect(address(page, BOB_SHORT)).toBeVisible();
    const connects = await requests(page, 'eth_requestAccounts');
    expect(connects.map(({ wallet }) => wallet)).toEqual([phantom.rdns]);
  });

  test('closes the chooser without connecting', async ({ page }) => {
    await open(page, [metamask, phantom]);
    const dialog = await openChooser(page);

    await dialog.getByRole('button', { name: 'Close' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(connectButton(page)).toBeVisible();
    expect(await requests(page, 'eth_requestAccounts')).toEqual([]);
  });

  test('connects a wallet that only provides window.ethereum', async ({ page }) => {
    await open(page, [{ ...metamask, legacy: true, isMetaMask: true }]);

    await connectWith(page);

    await expect(address(page, ALICE_SHORT)).toBeVisible();
  });

  test('says it is waiting while the wallet asks the person', async ({ page }) => {
    await open(page, [{ ...metamask, stallConnect: true }]);
    const button = connectButton(page);
    await ready(page);

    await connectWith(page);

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Approve the connection in your wallet.')).toBeVisible();
    await expect(button).toHaveAttribute('aria-busy', 'true');

    // A second press while waiting asks the wallet nothing more. `aria-disabled`
    // does not stop a real press, so the press is forced here too.
    await button.click({ force: true });
    expect(await requests(page, 'eth_requestAccounts')).toHaveLength(1);
  });

  test('says when the connection is declined, and offers to connect again', async ({ page }) => {
    await open(page, [{ ...metamask, rejectConnect: true }]);

    await connectWith(page);

    await expect(page.getByText('The connection was canceled.')).toBeVisible();
    await expect(connectButton(page)).toBeEnabled();
  });
});

test.describe('while connected', () => {
  test('follows the wallet account, and returns to idle when it locks', async ({ page }) => {
    await open(page, [metamask]);
    await connectWith(page);
    await expect(address(page, ALICE_SHORT)).toBeVisible();

    await setAccounts(page, metamask.rdns, [BOB.toLowerCase()]);
    await expect(address(page, BOB_SHORT)).toBeVisible();
    await expect(address(page, ALICE_SHORT)).toHaveCount(0);

    await setAccounts(page, metamask.rdns, []);
    await expect(prompt(page)).toBeVisible();
    await expect(connectButton(page)).toBeEnabled();
    await expect(connected(page)).toHaveCount(0);
  });

  test('reconnects after a reload without a prompt', async ({ page }) => {
    await open(page, [metamask]);
    await connectWith(page);
    await expect(address(page, ALICE_SHORT)).toBeVisible();

    await page.reload();

    await expect(address(page, ALICE_SHORT)).toBeVisible();
    expect(await requests(page, 'eth_requestAccounts')).toEqual([]);
    expect((await requests(page, 'eth_accounts')).length).toBeGreaterThan(0);
  });

  for (const canRevoke of [true, false]) {
    test(`disconnects, and stays disconnected after a reload (${
      canRevoke ? 'wallet can revoke' : 'wallet cannot revoke'
    })`, async ({ page }) => {
      await open(page, [{ ...metamask, canRevoke }]);
      await connectWith(page);
      await expect(address(page, ALICE_SHORT)).toBeVisible();

      await page.getByRole('button', { name: 'Disconnect wallet' }).click();

      await expect(prompt(page)).toBeVisible();
      await expect(connected(page)).toHaveCount(0);
      await expect
        .poll(async () => (await requests(page, 'wallet_revokePermissions')).length)
        .toBe(1);

      await page.reload();

      await ready(page);
      await expect(connected(page)).toHaveCount(0);
      expect(await requests(page, 'eth_accounts')).toEqual([]);

      await connectWith(page);
      await expect(address(page, ALICE_SHORT)).toBeVisible();
    });
  }
});

test.describe('by keyboard', () => {
  /** Opens the chooser with the keyboard, which puts focus on its first wallet. */
  const chooseByKeyboard = async (page: Page) => {
    await open(page, [metamask, phantom]);
    await ready(page);
    await connectButton(page).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'MetaMask' })).toBeFocused();
  };

  test('moves focus to what replaces the button pressed', async ({ page }) => {
    await chooseByKeyboard(page);

    await page.keyboard.press('Enter');
    await expect(connected(page)).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Your wallet' })).toBeFocused();

    await page.getByRole('button', { name: 'Disconnect wallet' }).focus();
    await page.keyboard.press('Enter');
    await expect(connectButton(page)).toBeFocused();
  });

  test('returns focus to the connect button when the chooser is left', async ({ page }) => {
    await chooseByKeyboard(page);

    await page.keyboard.press('Escape');

    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(connectButton(page)).toBeFocused();
  });
});
