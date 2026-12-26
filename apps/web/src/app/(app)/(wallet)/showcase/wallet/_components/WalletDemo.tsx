'use client';

import { useRef } from 'react';
import { Heading, VStack } from '@/components';
import { ConnectWallet } from '@/components/Wallet';

/** The wallet connection in a card, whose heading takes keyboard focus when the pressed button goes away. */
export function WalletDemo() {
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <VStack gap={6} className='w-full rounded-xl border bg-card p-5 shadow-sm sm:p-8'>
      <Heading as='h2' level={3} ref={headingRef} tabIndex={-1} className='outline-none'>
        Your wallet
      </Heading>
      <ConnectWallet className='w-full' focusFallbackRef={headingRef} />
    </VStack>
  );
}
