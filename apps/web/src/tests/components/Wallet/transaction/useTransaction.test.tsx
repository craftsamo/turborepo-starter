import { StrictMode, useEffect } from 'react';
import { sepolia } from 'viem/chains';
import { useTransaction } from '@/components/Wallet/transaction';
import { ALICE, BOB, HASH, SEPOLIA_HEX } from '../../../helpers/fixtures';
import {
  confirm,
  CONTRACT,
  heldWallet,
  reachPending,
  reachSigning,
  REQUEST,
  sends,
  setupTransaction as setup,
  type HeldWallet,
} from '../../../helpers/heldTransaction';
import { act, renderHook } from '../../../testUtils';

/** How long the hook waits between two asks for the receipt. */
const POLL_MS = 4_000;

const waitForNextAsk = () =>
  act(async () => {
    vi.advanceTimersByTime(POLL_MS);
  });

afterEach(() => {
  vi.useRealTimers();
});

describe('useTransaction', () => {
  it('switches, checks the account, sends and waits for the receipt', async () => {
    const { result, wallet, onConfirmed, send } = setup();
    expect(result.current.status).toEqual({ kind: 'idle' });

    send();
    expect(result.current.status).toEqual({ kind: 'checking' });
    await wallet.answer('eth_chainId', '0x1');
    expect(result.current.status).toEqual({ kind: 'switching' });
    await wallet.answer('wallet_switchEthereumChain', null);
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    await wallet.answer('eth_accounts', [ALICE]);
    expect(result.current.status).toEqual({ kind: 'signing' });
    await wallet.answer('eth_sendTransaction', HASH);
    expect(result.current.status).toEqual({ kind: 'pending', hash: HASH });
    expect(onConfirmed).not.toHaveBeenCalled();
    await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).toHaveBeenCalledTimes(1);
    expect(wallet.methods()).toEqual([
      'eth_chainId',
      'wallet_switchEthereumChain',
      'eth_chainId',
      'eth_accounts',
      'eth_sendTransaction',
      'eth_getTransactionReceipt',
    ]);
    expect(wallet.request).toHaveBeenCalledWith({
      method: 'eth_sendTransaction',
      params: [
        { from: ALICE, to: CONTRACT, data: '0xd0e30db0', value: '0x1', chainId: SEPOLIA_HEX },
      ],
    });
  });

  it('ignores a second send while one is under way, even before a re-render', async () => {
    const { result, wallet, send } = setup();

    act(() => {
      result.current.send(REQUEST);
      result.current.send(REQUEST);
    });
    expect(wallet.request).toHaveBeenCalledTimes(1);

    await reachSigning(wallet);
    send();
    expect(result.current.status).toEqual({ kind: 'signing' });
    expect(wallet.request).toHaveBeenCalledTimes(3);
  });

  it('keeps the same send and the request it was called with, and calls the latest onConfirmed', async () => {
    const { result, rerender, wallet, onConfirmed, input } = setup();
    const { send } = result.current;
    const request = { ...REQUEST };
    const laterOnConfirmed = vi.fn();

    act(() => send(request));
    request.to = BOB;
    rerender({ ...input, onConfirmed: laterOnConfirmed });
    expect(result.current.send).toBe(send);
    await confirm(wallet);

    expect(wallet.request).toHaveBeenCalledWith({
      method: 'eth_sendTransaction',
      params: [expect.objectContaining({ to: CONTRACT })],
    });
    expect(laterOnConfirmed).toHaveBeenCalledTimes(1);
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('sends with the input of the latest render', async () => {
    const { result, rerender, wallet, input } = setup();
    const { send } = result.current;

    rerender({ ...input, address: BOB });
    act(() => send(REQUEST));
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    await wallet.answer('eth_accounts', [BOB]);

    expect(result.current.send).toBe(send);
    expect(wallet.request).toHaveBeenLastCalledWith({
      method: 'eth_sendTransaction',
      params: [expect.objectContaining({ from: BOB })],
    });
  });

  it('sends nothing when the wallet has another account selected', async () => {
    const { result, wallet, send } = setup();

    send();
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    await wallet.answer('eth_accounts', [BOB]);

    expect(result.current.status).toEqual({ kind: 'accountChanged' });
    expect(wallet.request).toHaveBeenCalledTimes(2);
  });

  it('checks the account after the network prompt, where it can have changed', async () => {
    const { result, wallet, send } = setup();

    send();
    await wallet.answer('eth_chainId', '0x1');
    await wallet.answer('wallet_switchEthereumChain', null);
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    await wallet.answer('eth_accounts', [BOB]);

    expect(result.current.status).toEqual({ kind: 'accountChanged' });
    expect(sends(wallet)).toBe(0);
  });

  it('is rejected when the person declines the transaction, and can send again', async () => {
    const { result, wallet, send } = setup();

    send();
    await reachSigning(wallet);
    await wallet.refuse('eth_sendTransaction', { code: 4001 });
    expect(result.current.status).toEqual({ kind: 'rejected' });

    send();
    expect(result.current.status).toEqual({ kind: 'checking' });
  });

  it.each([
    [
      'fails with another error',
      (wallet: HeldWallet) => wallet.refuse('eth_sendTransaction', { code: -32603 }),
    ],
    [
      'answers with something that is no hash',
      (wallet: HeldWallet) => wallet.answer('eth_sendTransaction', null),
    ],
  ])('cannot tell whether it was sent when the wallet %s', async (_when, answer) => {
    const { result, unmount, mount, wallet, send } = setup();

    send();
    await reachSigning(wallet);
    await answer(wallet);
    expect(result.current.status).toEqual({ kind: 'unclear' });
    unmount();

    expect(mount().result.current.status).toEqual({ kind: 'unclear' });
  });

  it('says the chain was rejected when the person declines the switch', async () => {
    const { result, wallet, send } = setup();

    send();
    await wallet.answer('eth_chainId', '0x1');
    await wallet.refuse('wallet_switchEthereumChain', { code: 4001 });

    expect(result.current.status).toEqual({ kind: 'chainRejected' });
  });

  it('fails without a provider', async () => {
    const { result, wallet, send } = setup({ provider: null });

    send();

    expect(result.current.status).toEqual({ kind: 'failed' });
    expect(wallet.request).not.toHaveBeenCalled();
  });

  it('reports a reverted receipt without calling onConfirmed', async () => {
    const { result, wallet, onConfirmed, send } = setup();

    send();
    await reachPending(wallet);
    await wallet.answer('eth_getTransactionReceipt', { status: '0x0' });

    expect(result.current.status).toEqual({ kind: 'reverted', hash: HASH });
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('sends again after a confirmation', async () => {
    const { result, wallet, onConfirmed, send } = setup();

    send();
    await confirm(wallet);
    send();
    expect(result.current.status).toEqual({ kind: 'checking' });
    await confirm(wallet);

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).toHaveBeenCalledTimes(2);
  });

  it('follows the wallet to another network and back while pending', async () => {
    vi.useFakeTimers();
    const { result, wallet, onConfirmed, send } = setup();
    send();
    await reachPending(wallet);

    await wallet.answer('eth_getTransactionReceipt', null);
    await wallet.answer('eth_chainId', '0x1');
    expect(result.current.status).toEqual({ kind: 'offChain', hash: HASH });
    const asked = wallet.request.mock.calls.length;
    send();
    expect(wallet.request).toHaveBeenCalledTimes(asked);

    await waitForNextAsk();
    await wallet.answer('eth_getTransactionReceipt', null);
    await wallet.answer('eth_chainId', SEPOLIA_HEX);
    expect(result.current.status).toEqual({ kind: 'pending', hash: HASH });

    await waitForNextAsk();
    await wallet.answer('eth_getTransactionReceipt', { status: '0x1' });
    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).toHaveBeenCalledTimes(1);
  });
});

describe('useTransaction under Strict Mode', () => {
  it('sends after the remount', async () => {
    const { result, wallet, onConfirmed, send } = setup({}, { strict: true });

    send();
    await confirm(wallet);

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
    expect(onConfirmed).toHaveBeenCalledTimes(1);
  });

  it('finishes a send started by a mount effect, before the remount', async () => {
    const wallet = heldWallet();
    const effect = vi.fn();
    const { result } = renderHook(
      () => {
        const transaction = useTransaction({
          id: 'mount-effect',
          provider: wallet.provider,
          address: ALICE,
          chain: sepolia,
        });
        const { send } = transaction;
        useEffect(() => {
          effect();
          send(REQUEST);
        }, [send]);
        return transaction;
      },
      { wrapper: StrictMode },
    );
    expect(effect).toHaveBeenCalledTimes(2);

    await confirm(wallet);

    expect(result.current.status).toEqual({ kind: 'confirmed', hash: HASH });
  });
});
