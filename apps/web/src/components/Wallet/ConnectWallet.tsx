'use client';

import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { Button } from '@workspace/ui/components/button';
import { cn } from '@workspace/ui/lib/utils';
import { Spinner } from '@/components';
import { AddressText } from './AddressText';
import { ConnectDialog } from './ConnectDialog';
import { useWalletMessages } from './messages';
import { NoWallet } from './NoWallet';
import type { WalletInfo } from './types';
import { WalletIcon } from './WalletIcon';
import { useWallet } from './WalletProvider';

/** The `size` of the icon beside an address, in pixels. */
const ADDRESS_ICON_SIZE = 32;

/** What the connection shows in one state. */
interface WalletContent {
  /** The text that changes with the state; announced to screen readers. */
  message: ReactNode;
  /** Under the message. */
  below?: ReactNode;
}

interface ConnectWalletProps {
  /** Shown under the connected wallet's address. */
  children?: ReactNode;
  className?: string;
  /**
   * The element that takes keyboard focus when the control pressed goes away from the screen and
   * there is nowhere else to put focus. Pass a ref whose identity does not change.
   */
  focusFallbackRef?: RefObject<HTMLElement | null>;
}

/** The wallet connection in the state the wallet is in: the message, and the control or the connected wallet under it. */
export function ConnectWallet({ children, className, focusFallbackRef }: ConnectWalletProps) {
  const t = useWalletMessages();
  const { state, connect, disconnect } = useWallet();
  const { status, wallets } = state;
  const connectRef = useRef<HTMLButtonElement>(null);
  /** Set while a press on one of this card's controls is changing the state. */
  const pressed = useRef(false);

  /**
   * A press usually unmounts the button pressed, which drops keyboard focus to the document. Put
   * focus on what took its place, so the keyboard stays where the person was working. Only a press
   * moves focus; a change the wallet reports on its own leaves it alone.
   */
  useEffect(() => {
    if (!pressed.current) return;
    const active = document.activeElement;
    if (!active || active === document.body) {
      const next = connectRef.current;
      (next ?? focusFallbackRef?.current)?.focus();
    }
    // While the wallet answers, the button shown now goes away in turn.
    if (status.kind !== 'connecting') pressed.current = false;
  }, [status.kind, focusFallbackRef]);

  const connectButton = (busy = false) => (
    // aria-disabled instead of disabled: a disabled button drops keyboard focus to the page.
    <Button
      ref={connectRef}
      className='w-full aria-disabled:opacity-50'
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={() => {
        if (busy) return;
        pressed.current = true;
        connect();
      }}
    >
      {busy && <Spinner className='size-4' />}
      {t.connect}
    </Button>
  );

  const message = (text: string) => <p className='text-sm text-muted-foreground'>{text}</p>;

  const content = ((): WalletContent => {
    switch (status.kind) {
      case 'detecting':
        return { message: message(t.prompt), below: connectButton(true) };
      case 'missing':
        return {
          message: <p className='font-medium'>{t.missingTitle}</p>,
          below: <NoWallet />,
        };
      case 'idle':
      case 'choosing':
        return {
          message: message(t.prompt),
          below: connectButton(),
        };
      case 'connecting':
        return { message: message(t.connecting), below: connectButton(true) };
      case 'rejected':
        return {
          message: message(t.rejected),
          below: connectButton(),
        };
      case 'failed':
        return {
          message: message(t.failed),
          below: connectButton(),
        };
      case 'connected': {
        const { walletId, address } = status;
        const info: WalletInfo = wallets.find(({ id }) => id === walletId) ?? {
          id: walletId,
          name: null,
          icon: null,
          rdns: null,
        };

        return {
          message: (
            <div className='flex items-center gap-3'>
              <WalletIcon info={info} size={ADDRESS_ICON_SIZE} />
              <div className='flex min-w-0 flex-col'>
                <p className='text-xs text-muted-foreground'>
                  {t.connected(info.name ?? t.browserWallet)}
                </p>
                <AddressText address={address} />
              </div>
              <Button
                variant='ghost'
                size='sm'
                className='ml-auto'
                aria-label={t.disconnectLabel}
                onClick={() => {
                  pressed.current = true;
                  disconnect();
                }}
              >
                {t.disconnect}
              </Button>
            </div>
          ),
          below: children,
        };
      }
    }
  })();

  return (
    <>
      <div className={cn('flex flex-col gap-4', className)}>
        <div aria-live='polite' className='flex flex-col gap-1'>
          {content.message}
        </div>
        {content.below}
      </div>
      <ConnectDialog
        onPicked={() => {
          pressed.current = true;
        }}
        onClosed={() => (connectRef.current ?? focusFallbackRef?.current)?.focus()}
      />
    </>
  );
}
