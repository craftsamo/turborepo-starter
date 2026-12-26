import { foundry } from 'viem/chains';
import type { TransactionInput } from '@/components/Wallet/transaction';
import { ALICE, BOB, HASH, SEPOLIA_HEX } from '../../../helpers/fixtures';
import {
  confirm,
  reachPending,
  reachSigning,
  REQUEST,
  sends,
  setupTransaction as setup,
  type HeldWallet,
} from '../../../helpers/heldTransaction';
import { act } from '../../../testUtils';

describe('useTransaction after the component is gone', () => {
  it.each([false, true])(
    'shows the pending transaction again and confirms it (Strict Mode: %s)',
    async (strict) => {
      const { unmount, mount, input, wallet, onConfirmed, send } = setup({}, { strict });
      send();
      await reachPending(wallet);
      unmount();

      const onConfirmedAgain = vi.fn();
      const { result } = mount({ ...input, onConfirmed: onConfirmedAgain });
      expect(result.current.status).toEqual({ kind: 'pending', hash: HASH });
      const asked = wallet.request.mock.calls.length;
      act(() => result.current.send(REQUEST));
      expect(wallet.request).toHaveBeenCalledTimes(asked);

      await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });

      expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
      expect(onConfirmedAgain).toHaveBeenCalledTimes(1);
      expect(onConfirmed).not.toHaveBeenCalled();
    },
  );

  it('keeps the transaction the wallet signs after the unmount, and sends it only once', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    await reachSigning(wallet);
    unmount();
    await wallet.answer('eth_sendTransaction', HASH);

    const { result } = mount();
    expect(result.current.status).toEqual({ kind: 'pending', hash: HASH });
    act(() => result.current.send(REQUEST));
    expect(sends(wallet)).toBe(1);

    await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });
    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
  });

  it('shows a confirmation that happened meanwhile, without calling onConfirmed', async () => {
    const { unmount, mount, wallet, onConfirmed, send } = setup();
    send();
    await reachPending(wallet);
    unmount();
    await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });

    const { result } = mount();

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('sends nothing when it goes during the checks, and is idle on return', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    unmount();

    await reachSigning(wallet);

    expect(sends(wallet)).toBe(0);
    expect(mount().result.current.status).toEqual({ kind: 'idle' });
  });

  it('sends nothing when it goes while the account is read, the last step before sending', async () => {
    const { unmount, wallet, send } = setup();
    send();
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    unmount();

    await wallet.answer('eth_accounts', [ALICE]);

    expect(sends(wallet)).toBe(0);
  });

  it('goes on while another component still shows the transaction', async () => {
    const { unmount, mount, wallet, send } = setup();
    const { result } = mount();
    send();
    unmount();

    await confirm(wallet);

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
  });

  it('sends nothing when it goes during the network prompt', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    await wallet.answer('eth_chainId', '0x1');
    unmount();

    await wallet.answer('wallet_switchEthereumChain', null);
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    await wallet.answer('eth_accounts', [ALICE]);

    expect(sends(wallet)).toBe(0);
    expect(mount().result.current.status).toEqual({ kind: 'idle' });
  });

  it('goes on to the wallet when a component is back before the checks end', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    unmount();
    const { result } = mount();
    expect(result.current.status).toEqual({ kind: 'checking' });

    await reachSigning(wallet);

    expect(result.current.status).toEqual({ kind: 'signing' });
    expect(sends(wallet)).toBe(1);
  });

  it('forgets a rejection once nobody shows it', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    await reachSigning(wallet);
    await wallet.refuse('eth_sendTransaction', { code: 4001 });
    unmount();

    expect(mount().result.current.status).toEqual({ kind: 'idle' });
  });

  it.each<[string, (wallet: HeldWallet, unmount: () => void) => Promise<void>]>([
    [
      'is declined',
      async (wallet, unmount) => {
        await reachSigning(wallet);
        await wallet.refuse('eth_sendTransaction', { code: 4001 });
        unmount();
      },
    ],
    [
      'is left during the checks',
      async (wallet, unmount) => {
        unmount();
        await reachSigning(wallet);
      },
    ],
  ])('warns again of an unclear transaction after a later send %s', async (_how, leave) => {
    const { result, unmount, mount, wallet, send } = setup();
    send();
    await reachSigning(wallet);
    await wallet.refuse('eth_sendTransaction', { code: -32603 });
    expect(result.current.status).toEqual({ kind: 'unclear' });

    send();
    await leave(wallet, unmount);

    expect(mount().result.current.status).toEqual({ kind: 'unclear' });
  });

  it('forgets an unclear transaction once a later one was sent', async () => {
    const { result, unmount, mount, wallet, send } = setup();
    send();
    await reachSigning(wallet);
    await wallet.refuse('eth_sendTransaction', { code: -32603 });
    send();
    await confirm(wallet);
    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    send();
    await reachSigning(wallet);
    await wallet.refuse('eth_sendTransaction', { code: 4001 });
    unmount();

    expect(mount().result.current.status).toEqual({ kind: 'idle' });
  });

  it('forgets a rejection that nobody was there to see', async () => {
    const { unmount, mount, wallet, send } = setup();
    send();
    await reachSigning(wallet);
    unmount();
    await wallet.refuse('eth_sendTransaction', { code: 4001 });

    expect(mount().result.current.status).toEqual({ kind: 'idle' });
  });
});

describe('useTransaction with another account, chain or id', () => {
  it.each<[string, Partial<TransactionInput>]>([
    ['address', { address: BOB }],
    ['chain', { chain: foundry }],
    ['id', { id: 'unwrap' }],
  ])('gives another %s its own status, and keeps the first one', async (_what, other) => {
    const { result, rerender, input, wallet, onConfirmed, send } = setup();
    send();
    await reachPending(wallet);

    rerender({ ...input, ...other });
    expect(result.current.status).toEqual({ kind: 'idle' });
    rerender(input);
    expect(result.current.status).toEqual({ kind: 'pending', hash: HASH });
    rerender({ ...input, ...other });
    await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });
    expect(result.current.status).toEqual({ kind: 'idle' });
    rerender(input);

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('sends nothing for an account that is changed during the checks', async () => {
    const { result, rerender, input, wallet, send } = setup();
    send();
    rerender({ ...input, address: BOB });

    await reachSigning(wallet);
    rerender(input);

    expect(sends(wallet)).toBe(0);
    expect(result.current.status).toEqual({ kind: 'idle' });
  });
});
