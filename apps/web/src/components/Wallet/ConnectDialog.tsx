import { ChevronRight } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@workspace/ui/components/dialog';
import { useWalletMessages } from './messages';
import { OtherWallets } from './OtherWallets';
import { ROW_ICON_SIZE, WalletIcon } from './WalletIcon';
import { useWallet } from './WalletProvider';

interface ConnectDialogProps {
  /** Called when the user picks a wallet, so the card can keep keyboard focus. */
  onPicked: () => void;
  /**
   * Called once the dialog has closed, to put keyboard focus back on the card. Radix returns focus
   * only to a `DialogTrigger`, and this dialog has none: the card's connect button opens it through
   * the wallet state.
   */
  onClosed: () => void;
}

/**
 * Where the user picks a wallet to connect, with the other wallet apps under the ones found. It is
 * open exactly while the wallet is `choosing`.
 */
export function ConnectDialog({ onPicked, onClosed }: ConnectDialogProps) {
  const t = useWalletMessages();
  const { state, connect, cancelChoose } = useWallet();

  return (
    <Dialog
      open={state.status.kind === 'choosing'}
      onOpenChange={(open) => {
        if (!open) cancelChoose();
      }}
    >
      <DialogContent
        // Many wallets, or a phone held sideways, make the list taller than the screen.
        className='max-h-[calc(100svh-2rem)] overflow-y-auto'
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClosed();
        }}
      >
        <DialogHeader className='text-left'>
          <DialogTitle>{t.connect}</DialogTitle>
          <DialogDescription className='sr-only'>{t.choose}</DialogDescription>
        </DialogHeader>
        <ul className='flex flex-col gap-2'>
          {state.wallets.map((info) => (
            <li key={info.id}>
              <Button
                variant='outline'
                className='h-12 w-full justify-start gap-3'
                onClick={() => {
                  onPicked();
                  connect(info.id);
                }}
              >
                <WalletIcon info={info} size={ROW_ICON_SIZE} />
                {info.name ?? t.browserWallet}
                <ChevronRight aria-hidden='true' className='ml-auto text-muted-foreground' />
              </Button>
            </li>
          ))}
        </ul>
        <OtherWallets />
      </DialogContent>
    </Dialog>
  );
}
