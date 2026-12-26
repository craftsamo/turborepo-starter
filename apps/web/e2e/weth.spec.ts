import { expect, test, type Page } from '@playwright/test';
import { appChain } from '../src/config/chain';
import { WETH_ADDRESS } from '../src/contracts/weth';
import {
  ALICE,
  asked,
  BOB,
  connectWith,
  installWallets,
  metamask,
  setAccounts,
  type StandIn,
} from './standInWallet';
import { installWethBalances } from './standInWeth';

/**
 * The balances and the transaction of a connected wallet, against a stand-in wallet and balances
 * (see standInWallet.ts and standInWeth.ts). Nothing here depends on the viewport.
 */

const CHAIN_ID = `0x${appChain.id.toString(16)}`;
const BEFORE = { eth: '1000000000000000000', weth: '0' };
const AFTER = { eth: '999900000000000000', weth: '100000000000000' };

const connect = async (
  page: Page,
  wallet: Partial<StandIn> = {},
  answers: Parameters<typeof installWethBalances>[1] = [BEFORE, AFTER],
) => {
  await installWethBalances(page, answers);
  await installWallets(page, [{ ...metamask, ...wallet }]);
  await page.goto('/showcase/wallet');
  await connectWith(page);
};

const balance = (page: Page, symbol: 'ETH' | 'WETH') =>
  page.locator(`dt:text-is("${symbol}") + dd`);
const wrapButton = (page: Page) => page.getByRole('button', { name: 'Wrap 0.0001 ETH' });
const wrap = async (page: Page) => {
  await expect(balance(page, 'ETH')).toHaveText('1');
  await wrapButton(page).click();
};

/** The requests that change something or ask the person, in the order the wallet got them. */
const prompts = async (page: Page) =>
  (await asked(page)).filter(({ method }) =>
    ['wallet_switchEthereumChain', 'wallet_addEthereumChain', 'eth_sendTransaction'].includes(
      method,
    ),
  );
const promptedMethods = async (page: Page) => (await prompts(page)).map(({ method }) => method);

const expectCanPressAgain = (page: Page) =>
  expect(wrapButton(page)).not.toHaveAttribute('aria-disabled', 'true');

test('shows the balances of the connected account', async ({ page }) => {
  await connect(page, {}, [AFTER]);

  await expect(balance(page, 'ETH')).toHaveText('0.9999');
  await expect(balance(page, 'WETH')).toHaveText('0.0001');
});

test('says when the balances could not be read, and reads them on the next try', async ({
  page,
}) => {
  await connect(page, {}, ['fail', BEFORE]);
  await expect(page.getByText('Could not read the balances.')).toBeVisible();

  await page.getByRole('button', { name: 'Try again' }).click();

  await expect(balance(page, 'ETH')).toHaveText('1');
});

test('wraps ether, and shows the balances after it', async ({ page }) => {
  await connect(page);

  await wrap(page);

  await expect(page.getByText('Confirmed.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'View transaction' })).toHaveAttribute(
    'href',
    /^https:\/\/sepolia\.etherscan\.io\/tx\/0x(ab){32}$/,
  );
  await expect(balance(page, 'ETH')).toHaveText('0.9999');
  await expect(balance(page, 'WETH')).toHaveText('0.0001');
  expect(await prompts(page)).toEqual([
    {
      wallet: metamask.rdns,
      method: 'eth_sendTransaction',
      params: [
        {
          from: ALICE,
          to: WETH_ADDRESS,
          data: '0xd0e30db0',
          value: '0x5af3107a4000',
          chainId: CHAIN_ID,
        },
      ],
    },
  ]);
});

test('asks a wallet on another chain to switch before sending', async ({ page }) => {
  await connect(page, { chainId: 1 });

  await wrap(page);

  await expect(page.getByText('Confirmed.')).toBeVisible();
  expect(await promptedMethods(page)).toEqual([
    'wallet_switchEthereumChain',
    'eth_sendTransaction',
  ]);
});

test('has a wallet without the chain add it first', async ({ page }) => {
  await connect(page, { chainId: 1, addChain: 'added' });

  await wrap(page);

  await expect(page.getByText('Confirmed.')).toBeVisible();
  expect(await promptedMethods(page)).toEqual([
    'wallet_switchEthereumChain',
    'wallet_addEthereumChain',
    'wallet_switchEthereumChain',
    'eth_sendTransaction',
  ]);
  const [, added] = await prompts(page);
  expect(added.params).toEqual([expect.objectContaining({ chainId: CHAIN_ID })]);
});

test('sends nothing when adding the chain is declined', async ({ page }) => {
  await connect(page, { chainId: 1, addChain: 'rejected' });

  await wrap(page);

  await expect(
    page.getByText(`The wallet stayed on another network. This needs ${appChain.name}.`),
  ).toBeVisible();
  expect(await promptedMethods(page)).not.toContain('eth_sendTransaction');
  await expectCanPressAgain(page);
});

test('says when the transaction is declined', async ({ page }) => {
  await connect(page, { rejectSend: true });

  await wrap(page);

  await expect(page.getByText('You declined the transaction.')).toBeVisible();
  await expectCanPressAgain(page);
});

test('finds its transaction again after leaving the page, and sends no other', async ({ page }) => {
  await connect(page, { stallReceipt: true });
  await wrap(page);
  await expect(page.getByText('Sent. Waiting for it to confirm.')).toBeVisible();

  await page.getByRole('link', { name: 'Back to showcase' }).click();
  await page.getByRole('link', { name: 'Open wallet demo' }).click();

  await expect(page.getByText('Sent. Waiting for it to confirm.')).toBeVisible();
  // `aria-disabled` does not stop a real press, so the press is forced here too.
  await wrapButton(page).click({ force: true });
  expect(await promptedMethods(page)).toEqual(['eth_sendTransaction']);
});

test('sends nothing when the wallet has another account selected', async ({ page }) => {
  await connect(page);
  await expect(balance(page, 'ETH')).toHaveText('1');

  // The page follows the wallet to BOB, while the wallet still answers with ALICE.
  await setAccounts(page, metamask.rdns, [BOB.toLowerCase()]);
  await expect(page.getByTitle(BOB)).toBeVisible();
  await wrapButton(page).click();

  await expect(page.getByText('Your wallet has another account selected.')).toBeVisible();
  expect(await promptedMethods(page)).toEqual([]);
});
