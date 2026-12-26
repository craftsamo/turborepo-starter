import { ChevronDown } from 'lucide-react';
import { isMobileDevice } from './device';
import { KNOWN_WALLETS, otherKnownWallets } from './knownWallets';
import { useWalletMessages } from './messages';
import { WalletApps } from './NoWallet';
import { useWallet } from './WalletProvider';

/**
 * Keeps other wallet apps within reach instead of leaving only the browser's built-in wallet to
 * choose. It starts open when none of the wallets found is a known one (Brave Wallet, say): the
 * person most likely came with MetaMask or Phantom and has to leave this browser to use it.
 */
export function OtherWallets() {
  const t = useWalletMessages();
  const { state } = useWallet();
  const others = otherKnownWallets(state.wallets);
  if (others.length === 0) return null;
  const noKnownWallet = others.length === Object.keys(KNOWN_WALLETS).length;

  return (
    <details data-slot='other-wallets' className='group' open={noKnownWallet}>
      <summary className='flex cursor-pointer list-none items-center gap-1 text-sm text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden'>
        {isMobileDevice() ? t.otherOpen : t.otherInstall}
        <ChevronDown
          aria-hidden='true'
          className='size-4 transition-transform group-open:rotate-180'
        />
      </summary>
      <div className='flex flex-col gap-2 pt-2'>
        <WalletApps wallets={others} />
      </div>
    </details>
  );
}
