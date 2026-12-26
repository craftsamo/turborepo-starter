const messages = {
  prompt: 'Connect your wallet to continue. No signature is requested.',
  connect: 'Connect wallet',
  choose: 'Choose a wallet to connect.',
  // Connecting.
  connecting: 'Approve the connection in your wallet.',
  rejected: 'The connection was canceled.',
  failed: 'Could not connect. Unlock your wallet and try again.',
  // Connected.
  connected: (wallet: string) => `Connected with ${wallet}`,
  disconnect: 'Disconnect',
  disconnectLabel: 'Disconnect wallet',
  browserWallet: 'Browser wallet',
  // Without a wallet.
  missingTitle: 'No wallet found',
  missingMobile: 'Reopen this page in your wallet app.',
  missingDesktop: 'Install a wallet extension, then reload this page.',
  openIn: (wallet: string) => `Open in ${wallet}`,
  install: (wallet: string) => `Get ${wallet}`,
  otherOpen: 'Open in another wallet',
  otherInstall: 'Get another wallet',
  copyUrl: "Copy this page's URL",
  copied: 'URL copied',
};

export type WalletMessages = typeof messages;

/**
 * The wallet UI reads all its copy through this hook. An app with an i18n library builds the same
 * object from its catalog here, and no component changes.
 */
export const useWalletMessages = (): WalletMessages => messages;
