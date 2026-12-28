import type { TransactionStatus } from './transaction/state';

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
  get: 'Get',
  asksFirst: 'Your browser asks before it switches to the app.',
  otherOpen: 'Open in another wallet',
  otherInstall: 'Get another wallet',
  copyUrl: "Copy this page's URL",
  copied: 'URL copied',
  // Sending a transaction.
  transaction: {
    checking: () => 'Checking your wallet.',
    switching: (network: string) => `Switch to ${network} in your wallet.`,
    signing: () => 'Confirm the transaction in your wallet.',
    pending: () => 'Sent. Waiting for it to confirm.',
    offChain: (network: string) => `Sent. Switch your wallet back to ${network} to see it confirm.`,
    confirmed: () => 'Confirmed.',
    rejected: () => 'You declined the transaction.',
    reverted: () => 'The transaction failed on the chain.',
    timedOut: () => "Still not confirmed. Your wallet's activity shows what became of it.",
    chainRejected: (network: string) =>
      `The wallet stayed on another network. This needs ${network}.`,
    chainUnsupported: (network: string) =>
      `Your wallet does not offer ${network}. Turn it on in the wallet's settings, or use another wallet.`,
    accountChanged: () =>
      'Your wallet has another account selected. Select the one shown here and try again.',
    unclear: () =>
      'Your wallet did not say whether it sent the transaction. Check its activity before you try again.',
    failed: () => 'Could not send the transaction. Try again.',
  } satisfies Record<Exclude<TransactionStatus['kind'], 'idle'>, (network: string) => string>,
  viewTransaction: 'View transaction',
};

export type WalletMessages = typeof messages;

/**
 * The wallet UI reads all its copy through this hook. An app with an i18n library builds the same
 * object from its catalog here, and no component changes.
 */
export const useWalletMessages = (): WalletMessages => messages;
