'use client';

import type { Chain } from 'viem';
import { cn } from '@workspace/ui/lib/utils';
import { explorerTxUrl } from '@/config/chain';
import { useWalletMessages } from '../messages';
import { hasFailed, type TransactionStatus } from './state';

interface TransactionNoticeProps {
  status: TransactionStatus;
  chain: Chain;
  className?: string;
}

/**
 * Where a transaction stands, in words, with a link to it once it was sent.
 *
 * The live region is rendered even when there is nothing to say: a screen reader announces only
 * what changes inside a live region that was there before. Space it with `not-empty:`, so that it
 * takes no room until then.
 */
export function TransactionNotice({ status, chain, className }: TransactionNoticeProps) {
  const t = useWalletMessages();
  const url = 'hash' in status ? explorerTxUrl(status.hash, chain) : undefined;

  return (
    <div aria-live='polite' className={cn('flex flex-col gap-1 text-sm', className)}>
      {status.kind !== 'idle' && (
        <p
          className={cn(
            hasFailed(status) ? 'font-medium text-foreground' : 'text-muted-foreground',
          )}
        >
          {t.transaction[status.kind](chain.name)}
        </p>
      )}
      {url && (
        <a href={url} target='_blank' rel='noopener noreferrer' className='w-fit underline'>
          {t.viewTransaction}
        </a>
      )}
    </div>
  );
}
