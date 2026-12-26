'use client';

import { useEffect, useRef, useState } from 'react';
import {
  decodeFunctionData,
  encodeFunctionData,
  formatEther,
  parseEther,
  type Address,
  type EIP1193Provider,
} from 'viem';
import { Button } from '@workspace/ui/components/button';
import { Spinner, VStack } from '@/components';
import {
  isSending,
  TransactionNotice,
  useTransaction,
  type TransactionRequest,
} from '@/components/Wallet/transaction';
import { appChain, explorerAddressUrl } from '@/config/chain';
import { WETH_ADDRESS, wethAbi } from '@/contracts/weth';
import { shortenAddress } from '@/lib/address';
import { formatEth } from '@/lib/ether';
import { useWethBalances } from './useWethBalances';

const DEPOSIT_WEI = parseEther('0.0001');
/** Exact, unlike a balance: the person compares it with what the wallet shows. */
const DEPOSIT_AMOUNT = `${formatEther(DEPOSIT_WEI)} ETH`;
const DEPOSIT_REQUEST: TransactionRequest = {
  to: WETH_ADDRESS,
  data: encodeFunctionData({ abi: wethAbi, functionName: 'deposit' }),
  value: DEPOSIT_WEI,
};
/** Read back from the calldata, so the summary names what is actually sent. */
const { functionName: DEPOSIT_FUNCTION } = decodeFunctionData({
  abi: wethAbi,
  data: DEPOSIT_REQUEST.data,
});

/** One block of Ethereum and its testnets. */
const CATCH_UP_MS = 12_000;

/** A balance, or its placeholder while the first read is under way. */
function Balance({ label, wei }: { label: string; wei: bigint | undefined }) {
  return (
    <div>
      <dt className='text-xs text-muted-foreground'>{label}</dt>
      <dd className='font-mono text-lg tabular-nums'>
        {wei === undefined ? (
          <>
            <span
              aria-hidden='true'
              className='inline-block h-5 w-24 animate-pulse rounded bg-muted align-middle'
            />
            <span className='sr-only'>Reading the balance</span>
          </>
        ) : (
          formatEth(wei)
        )}
      </dd>
    </div>
  );
}

interface WethDemoProps {
  address: Address;
  provider: EIP1193Provider | null;
}

/** The balances of the connected account, and a transaction that wraps some of its ETH. */
export function WethDemo({ address, provider }: WethDemoProps) {
  const { balances, failed, reload } = useWethBalances(address);
  const balancesRef = useRef<HTMLDivElement>(null);
  /** Counts the confirmed transactions, so that each one is followed by a late read. */
  const [confirmations, setConfirmations] = useState(0);
  const { status, send } = useTransaction({
    id: 'wrap',
    provider,
    address,
    chain: appChain,
    onConfirmed: () => {
      reload();
      setConfirmations((count) => count + 1);
    },
  });
  const sending = isSending(status);

  // The server's node can be a block behind the wallet's, so the read made on
  // confirmation may still show the old balances: read once more a block later.
  useEffect(() => {
    if (confirmations === 0) return;
    const timer = setTimeout(reload, CATCH_UP_MS);
    return () => clearTimeout(timer);
  }, [confirmations, reload]);

  return (
    <VStack gap={6} className='w-full border-t pt-6'>
      <div
        ref={balancesRef}
        role='group'
        aria-label='Balances'
        tabIndex={-1}
        className='w-full outline-none'
      >
        <p aria-live='polite' className='text-sm not-empty:mb-2'>
          {failed && 'Could not read the balances.'}
        </p>
        {failed ? (
          <Button
            variant='outline'
            size='sm'
            onClick={() => {
              // The button goes away at once; without this, keyboard focus would go with it.
              balancesRef.current?.focus();
              reload();
            }}
          >
            Try again
          </Button>
        ) : (
          <dl className='grid grid-cols-2 gap-4'>
            <Balance label='ETH' wei={balances?.eth} />
            <Balance label='WETH' wei={balances?.weth} />
          </dl>
        )}
      </div>

      {balances?.eth === 0n && (
        <p className='text-sm text-muted-foreground'>
          This account has no {appChain.name} ETH. A faucet gives some away for free.
        </p>
      )}

      <VStack gap={3} className='rounded-lg border p-4 text-sm'>
        <h3 className='font-medium'>What you will send</h3>
        <dl className='grid grid-cols-[auto_1fr] gap-x-6 gap-y-2'>
          <dt className='text-muted-foreground'>Network</dt>
          <dd>{appChain.name}</dd>
          <dt className='text-muted-foreground'>To</dt>
          <dd className='font-mono'>
            <a
              href={explorerAddressUrl(WETH_ADDRESS)}
              target='_blank'
              rel='noopener noreferrer'
              title={WETH_ADDRESS}
              className='underline'
            >
              <span aria-hidden='true'>{shortenAddress(WETH_ADDRESS)}</span>
              <span className='sr-only'>{WETH_ADDRESS}</span>
            </a>
          </dd>
          <dt className='text-muted-foreground'>Function</dt>
          <dd className='font-mono'>{DEPOSIT_FUNCTION}</dd>
          <dt className='text-muted-foreground'>Amount</dt>
          <dd>{DEPOSIT_AMOUNT}</dd>
        </dl>
        <p className='text-xs text-muted-foreground'>
          Compare this with what your wallet shows before you confirm.
        </p>
      </VStack>

      <div className='w-full'>
        {/* aria-disabled instead of disabled: a disabled button drops keyboard focus to the page. */}
        <Button
          className='w-full aria-disabled:opacity-50'
          aria-disabled={sending || undefined}
          aria-busy={sending || undefined}
          onClick={() => send(DEPOSIT_REQUEST)}
        >
          {sending && <Spinner className='size-4' />}
          Wrap {DEPOSIT_AMOUNT}
        </Button>
        <TransactionNotice status={status} chain={appChain} className='not-empty:mt-3' />
      </div>
    </VStack>
  );
}
