'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import { currentPageUrl, isMobileDevice } from './device';
import { KNOWN_WALLETS, type KnownWallet } from './knownWallets';
import { useWalletMessages } from './messages';
import { ROW_ICON_SIZE, WalletIcon } from './WalletIcon';
import { useWallet } from './WalletProvider';

/** How long the copy button says the URL was copied, in milliseconds. */
const COPIED_MS = 2000;

/** The button that copies the page's URL, or shows the URL to copy by hand when the clipboard is out of reach. */
function CopyUrl() {
  const t = useWalletMessages();
  const { linkQueryParams } = useWallet();
  const [copied, setCopied] = useState(false);
  const [manualUrl, setManualUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const url = currentPageUrl(linkQueryParams);
    try {
      await navigator.clipboard.writeText(url);
      setManualUrl(null);
      setCopied(true);
    } catch {
      setCopied(false);
      setManualUrl(url);
    }
  };

  return (
    <>
      <Button variant='ghost' className='w-full' onClick={copy}>
        {copied ? <Check aria-hidden='true' /> : <Copy aria-hidden='true' />}
        {copied ? t.copied : t.copyUrl}
      </Button>
      <p
        aria-live='polite'
        className={manualUrl ? 'font-mono text-xs break-all select-all' : 'sr-only'}
      >
        {manualUrl ?? (copied ? t.copied : '')}
      </p>
    </>
  );
}

/** Open the page in these wallet apps on mobile, or get them on a PC. */
export function WalletApps({ wallets }: { wallets: Array<[string, KnownWallet]> }) {
  const t = useWalletMessages();
  const { linkQueryParams } = useWallet();
  const mobile = isMobileDevice();
  const pageUrl = mobile ? currentPageUrl(linkQueryParams) : '';

  return (
    <>
      <ul className='flex flex-col gap-2'>
        {wallets.map(([rdns, wallet]) => (
          <li key={rdns}>
            <Button asChild variant='outline' className='h-12 w-full justify-start gap-3'>
              <a
                href={mobile ? wallet.openInApp(pageUrl) : wallet.download}
                {...(!mobile && { target: '_blank', rel: 'noopener noreferrer' })}
              >
                <WalletIcon
                  info={{ id: rdns, name: wallet.name, icon: null, rdns }}
                  size={ROW_ICON_SIZE}
                />
                {(mobile ? t.openIn : t.install)(wallet.name)}
                <ExternalLink aria-hidden='true' className='ml-auto text-muted-foreground' />
              </a>
            </Button>
          </li>
        ))}
      </ul>
      {mobile && <CopyUrl />}
    </>
  );
}

/** What to do without a wallet: open the page in a wallet app on a phone or tablet, install one on a PC. */
export function NoWallet() {
  const t = useWalletMessages();
  const mobile = isMobileDevice();

  return (
    <>
      <p className='text-sm text-muted-foreground'>{mobile ? t.missingMobile : t.missingDesktop}</p>
      <WalletApps wallets={Object.entries(KNOWN_WALLETS)} />
    </>
  );
}
