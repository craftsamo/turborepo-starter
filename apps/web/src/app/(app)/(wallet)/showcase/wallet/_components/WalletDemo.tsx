'use client';

import { useRef } from 'react';
import { Heading, VStack } from '@/components';
import { ConnectWallet, useWallet } from '@/components/Wallet';
import { WethDemo } from './WethDemo';

/** The wallet connection in a card, whose heading takes keyboard focus when the pressed button goes away. */
export function WalletDemo() {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { address, provider } = useWallet();

  return (
    <VStack gap={6} className='w-full rounded-xl border bg-card p-5 shadow-sm sm:p-8'>
      <Heading as='h2' level={3} ref={headingRef} tabIndex={-1} className='outline-none'>
        Your wallet
      </Heading>
      <ConnectWallet className='w-full' focusFallbackRef={headingRef}>
        {/* Keyed, so another account never shows the balances of the last one. */}
        {address && <WethDemo key={address} address={address} provider={provider} />}
      </ConnectWallet>
    </VStack>
  );
}
