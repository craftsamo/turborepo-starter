import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { KNOWN_WALLETS, otherKnownWallets, walletIcon } from '@/components/Wallet/knownWallets';
import type { WalletInfo } from '@/components/Wallet/types';

const info = (overrides: Partial<WalletInfo>): WalletInfo => ({
  id: 'uuid',
  name: null,
  icon: null,
  rdns: null,
  ...overrides,
});

const PAGE_URL = 'https://app.example.com/showcase/wallet';
const PAGE_URL_WITH_QUERY = `${PAGE_URL}?ref=abc`;
const PUBLIC_DIR = join(__dirname, '../../../../public');

describe('otherKnownWallets', () => {
  it('returns every known wallet when none are detected', () => {
    expect(otherKnownWallets([])).toEqual(Object.entries(KNOWN_WALLETS));
  });

  it('excludes a known wallet found by rdns', () => {
    expect(otherKnownWallets([info({ rdns: 'io.metamask' })]).map(([rdns]) => rdns)).toEqual([
      'app.phantom',
      'io.rabby',
    ]);
  });

  it('returns every known wallet when only an unknown wallet is detected', () => {
    expect(otherKnownWallets([info({ rdns: 'com.brave.wallet' })])).toEqual(
      Object.entries(KNOWN_WALLETS),
    );
  });

  it('hides nothing for an rdns that names an inherited property', () => {
    expect(otherKnownWallets([info({ rdns: 'constructor' })])).toEqual(
      Object.entries(KNOWN_WALLETS),
    );
  });
});

describe('openInApp', () => {
  it('opens the page in the MetaMask in-app browser', () => {
    expect(KNOWN_WALLETS['io.metamask']?.openInApp(PAGE_URL)).toBe(
      'https://link.metamask.io/dapp/app.example.com/showcase/wallet',
    );
  });

  it('opens the page in the Phantom in-app browser', () => {
    expect(KNOWN_WALLETS['app.phantom']?.openInApp(PAGE_URL)).toBe(
      'https://phantom.com/ul/browse/https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet?ref=https%3A%2F%2Fapp.example.com',
    );
  });

  it('opens the page in the Rabby Wallet in-app browser', () => {
    expect(KNOWN_WALLETS['io.rabby']?.openInApp(PAGE_URL)).toBe(
      'https://go.rabby.io/mobile/?_cmd=open-dapp&dapp=https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet',
    );
  });

  it('keeps the query of the page URL', () => {
    expect(KNOWN_WALLETS['io.metamask']?.openInApp(PAGE_URL_WITH_QUERY)).toBe(
      'https://link.metamask.io/dapp/app.example.com/showcase/wallet?ref=abc',
    );
    expect(KNOWN_WALLETS['app.phantom']?.openInApp(PAGE_URL_WITH_QUERY)).toBe(
      'https://phantom.com/ul/browse/https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet%3Fref%3Dabc?ref=https%3A%2F%2Fapp.example.com',
    );
    expect(KNOWN_WALLETS['io.rabby']?.openInApp(PAGE_URL_WITH_QUERY)).toBe(
      'https://go.rabby.io/mobile/?_cmd=open-dapp&dapp=https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet%3Fref%3Dabc',
    );
  });
});

describe('openInAppByScheme', () => {
  it('opens the page in the MetaMask in-app browser', () => {
    expect(KNOWN_WALLETS['io.metamask']?.openInAppByScheme(PAGE_URL)).toBe(
      'metamask://dapp/app.example.com/showcase/wallet',
    );
  });

  it('opens the page in the Phantom in-app browser', () => {
    expect(KNOWN_WALLETS['app.phantom']?.openInAppByScheme(PAGE_URL)).toBe(
      'phantom://browse/https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet?ref=https%3A%2F%2Fapp.example.com',
    );
  });

  it('opens the page in the Rabby Wallet in-app browser', () => {
    expect(KNOWN_WALLETS['io.rabby']?.openInAppByScheme(PAGE_URL)).toBe(
      'rabbygo://go.rabby.io/mobile/?_cmd=open-dapp&dapp=https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet',
    );
  });

  it('keeps the query of the page URL', () => {
    expect(KNOWN_WALLETS['io.metamask']?.openInAppByScheme(PAGE_URL_WITH_QUERY)).toBe(
      'metamask://dapp/app.example.com/showcase/wallet?ref=abc',
    );
    expect(KNOWN_WALLETS['app.phantom']?.openInAppByScheme(PAGE_URL_WITH_QUERY)).toBe(
      'phantom://browse/https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet%3Fref%3Dabc?ref=https%3A%2F%2Fapp.example.com',
    );
    expect(KNOWN_WALLETS['io.rabby']?.openInAppByScheme(PAGE_URL_WITH_QUERY)).toBe(
      'rabbygo://go.rabby.io/mobile/?_cmd=open-dapp&dapp=https%3A%2F%2Fapp.example.com%2Fshowcase%2Fwallet%3Fref%3Dabc',
    );
  });
});

describe('walletIcon', () => {
  it('uses the bundled icon of a known rdns, even when the wallet announces its own', () => {
    expect(walletIcon(info({ rdns: 'io.metamask', icon: 'data:image/svg+xml;base64,AAAA' }))).toBe(
      '/wallets/metamask.svg',
    );
    expect(walletIcon(info({ rdns: 'app.phantom' }))).toBe('/wallets/phantom.svg');
    expect(walletIcon(info({ rdns: 'io.rabby' }))).toBe('/wallets/rabby.svg');
  });

  it('falls back to the announced icon', () => {
    expect(walletIcon(info({ rdns: 'io.example', icon: 'data:image/png;base64,AAAA' }))).toBe(
      'data:image/png;base64,AAAA',
    );
  });

  it('has none for a wallet without any icon', () => {
    expect(walletIcon(info({}))).toBeNull();
    expect(walletIcon(info({ name: 'MetaMask' }))).toBeNull();
    expect(walletIcon(info({ rdns: 'constructor' }))).toBeNull();
  });
});

describe('KNOWN_WALLETS', () => {
  it.each(Object.values(KNOWN_WALLETS))('bundles the icon of $name', ({ icon }) => {
    expect(existsSync(join(PUBLIC_DIR, icon))).toBe(true);
  });
});
