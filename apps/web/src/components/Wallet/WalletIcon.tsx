import { Wallet } from 'lucide-react';
import { walletIcon } from './knownWallets';
import type { WalletInfo } from './types';

/** The `size` of the icon in a row that offers a wallet, in pixels. */
export const ROW_ICON_SIZE = 28;

interface WalletIconProps {
  info: WalletInfo;
  /** The width and height, in pixels. */
  size: number;
}

/** A wallet's icon in a square box, or a plain tile when it has none. */
export function WalletIcon({ info, size }: WalletIconProps) {
  const src = walletIcon(info);

  if (!src) {
    return (
      <span
        aria-hidden='true'
        style={{ width: size, height: size }}
        className='flex shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground'
      >
        <Wallet className='size-1/2' />
      </span>
    );
  }

  return (
    // Announced icons are data URIs the wallet supplies, which next/image cannot optimize.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=''
      width={size}
      height={size}
      className='shrink-0 rounded-md object-contain'
    />
  );
}
