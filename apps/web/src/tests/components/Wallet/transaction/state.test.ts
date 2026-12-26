import {
  hasFailed,
  initialTransactionStatus,
  isSending,
  isUnresolved,
  mayHaveSent,
  transactionReducer,
  type TransactionAction,
  type TransactionStatus,
} from '@/components/Wallet/transaction/state';
import { HASH } from '../../../helpers/fixtures';

const run = (status: TransactionStatus, ...actions: TransactionAction[]) =>
  actions.reduce(transactionReducer, status);

const CONFIRMED: TransactionStatus = { kind: 'confirmed', hash: HASH };
const FINISHED_FAILURES: TransactionStatus[] = [
  { kind: 'rejected' },
  { kind: 'reverted', hash: HASH },
  { kind: 'timedOut', hash: HASH },
  { kind: 'chainRejected' },
  { kind: 'chainUnsupported' },
  { kind: 'accountChanged' },
  { kind: 'unclear' },
  { kind: 'failed' },
];
const IN_FLIGHT: TransactionStatus[] = [
  { kind: 'checking' },
  { kind: 'switching' },
  { kind: 'signing' },
  { kind: 'pending', hash: HASH },
  { kind: 'offChain', hash: HASH },
];

describe('isSending and hasFailed', () => {
  it('name the states that wait and the states that failed, and nothing else', () => {
    for (const status of IN_FLIGHT) {
      expect(isSending(status)).toBe(true);
      expect(hasFailed(status)).toBe(false);
    }
    for (const status of FINISHED_FAILURES) {
      expect(isSending(status)).toBe(false);
      expect(hasFailed(status)).toBe(true);
    }
    for (const status of [initialTransactionStatus, CONFIRMED]) {
      expect(isSending(status)).toBe(false);
      expect(hasFailed(status)).toBe(false);
    }
  });
});

describe('mayHaveSent', () => {
  it('is true from the wallet showing the transaction on, unless nothing was sent', () => {
    const sent: TransactionStatus[] = [
      { kind: 'signing' },
      { kind: 'unclear' },
      { kind: 'pending', hash: HASH },
      { kind: 'offChain', hash: HASH },
      { kind: 'reverted', hash: HASH },
      { kind: 'timedOut', hash: HASH },
      CONFIRMED,
    ];
    const notSent: TransactionStatus[] = [
      initialTransactionStatus,
      { kind: 'checking' },
      { kind: 'switching' },
      { kind: 'rejected' },
      { kind: 'chainRejected' },
      { kind: 'chainUnsupported' },
      { kind: 'accountChanged' },
      { kind: 'failed' },
    ];

    for (const status of sent) expect(mayHaveSent(status)).toBe(true);
    for (const status of notSent) expect(mayHaveSent(status)).toBe(false);
  });
});

describe('isUnresolved', () => {
  it('is true only for a send that ended without the page knowing how', () => {
    const all = [initialTransactionStatus, ...IN_FLIGHT, CONFIRMED, ...FINISHED_FAILURES];

    expect(all.filter(isUnresolved).map(({ kind }) => kind)).toEqual(['timedOut', 'unclear']);
  });
});

describe('transactionReducer', () => {
  it('goes through checking, signing and pending to confirmed', () => {
    expect(run(initialTransactionStatus, { type: 'started' })).toEqual({ kind: 'checking' });
    expect(run(initialTransactionStatus, { type: 'started' }, { type: 'switched' })).toEqual({
      kind: 'signing',
    });
    const pending = run(
      initialTransactionStatus,
      { type: 'started' },
      { type: 'switched' },
      { type: 'sent', hash: HASH },
    );
    expect(pending).toEqual({ kind: 'pending', hash: HASH });
    expect(run(pending, { type: 'receipt', result: 'confirmed' })).toEqual(CONFIRMED);
  });

  it('only says switching once the wallet is asked to switch, and then goes on to signing', () => {
    expect(run({ kind: 'checking' }, { type: 'switchRequested' })).toEqual({ kind: 'switching' });
    expect(
      run(
        initialTransactionStatus,
        { type: 'started' },
        { type: 'switchRequested' },
        { type: 'switched' },
      ),
    ).toEqual({ kind: 'signing' });
  });

  it('ignores a switch request from any step but checking', () => {
    for (const status of [
      initialTransactionStatus,
      { kind: 'switching' } as const,
      { kind: 'signing' } as const,
      { kind: 'pending', hash: HASH } as const,
      { kind: 'offChain', hash: HASH } as const,
      CONFIRMED,
      ...FINISHED_FAILURES,
    ]) {
      expect(run(status, { type: 'switchRequested' })).toBe(status);
    }
  });

  it.each(['checking', 'switching'] as const)('moves from %s to signing', (kind) => {
    expect(run({ kind }, { type: 'switched' })).toEqual({ kind: 'signing' });
  });

  it.each(['chainRejected', 'chainUnsupported', 'accountChanged', 'failed'] as const)(
    'stops with %s while checking or switching',
    (reason) => {
      expect(run({ kind: 'checking' }, { type: 'stopped', reason })).toEqual({ kind: reason });
      expect(run({ kind: 'switching' }, { type: 'stopped', reason })).toEqual({ kind: reason });
    },
  );

  it.each(['rejected', 'failed'] as const)('stops with %s while signing', (reason) => {
    expect(run({ kind: 'signing' }, { type: 'stopped', reason })).toEqual({ kind: reason });
  });

  it.each(['reverted', 'timedOut'] as const)(
    'keeps the hash when the receipt says %s',
    (result) => {
      const state = run({ kind: 'pending', hash: HASH }, { type: 'receipt', result });
      expect(state).toEqual({ kind: result, hash: HASH });
    },
  );

  it('cannot tell whether it was sent only once the wallet was asked to send', () => {
    const unclear: TransactionAction = { type: 'stopped', reason: 'unclear' };

    expect(run({ kind: 'signing' }, unclear)).toEqual({ kind: 'unclear' });
    for (const status of [{ kind: 'checking' } as const, { kind: 'switching' } as const]) {
      expect(run(status, unclear)).toBe(status);
    }
  });

  it('moves between pending and offChain as the chain is seen, keeping the hash', () => {
    const pending: TransactionStatus = { kind: 'pending', hash: HASH };
    const offChain = run(pending, { type: 'chainSeen', onChain: false });

    expect(offChain).toEqual({ kind: 'offChain', hash: HASH });
    expect(run(offChain, { type: 'chainSeen', onChain: true })).toEqual(pending);
  });

  it('keeps the same status when the chain seen changes nothing', () => {
    const pending: TransactionStatus = { kind: 'pending', hash: HASH };
    const offChain: TransactionStatus = { kind: 'offChain', hash: HASH };

    expect(run(pending, { type: 'chainSeen', onChain: true })).toBe(pending);
    expect(run(offChain, { type: 'chainSeen', onChain: false })).toBe(offChain);
  });

  it('ignores the chain seen in every status without a transaction to wait for', () => {
    for (const status of [
      initialTransactionStatus,
      { kind: 'checking' } as const,
      { kind: 'switching' } as const,
      { kind: 'signing' } as const,
      CONFIRMED,
      ...FINISHED_FAILURES,
    ]) {
      expect(run(status, { type: 'chainSeen', onChain: false })).toBe(status);
    }
  });

  it('takes the receipt while offChain', () => {
    expect(run({ kind: 'offChain', hash: HASH }, { type: 'receipt', result: 'confirmed' })).toEqual(
      CONFIRMED,
    );
  });

  it('does not start a new send while one is under way', () => {
    for (const status of IN_FLIGHT) expect(run(status, { type: 'started' })).toBe(status);
  });

  it('starts again from idle, a confirmation and every finished failure', () => {
    for (const status of [initialTransactionStatus, CONFIRMED, ...FINISHED_FAILURES]) {
      expect(run(status, { type: 'started' })).toEqual({ kind: 'checking' });
    }
  });

  it('ignores results that do not follow the step it is in', () => {
    const idle = initialTransactionStatus;
    expect(run(idle, { type: 'switched' })).toBe(idle);
    expect(run(idle, { type: 'switchRequested' })).toBe(idle);
    expect(run(idle, { type: 'sent', hash: HASH })).toBe(idle);
    expect(run(idle, { type: 'stopped', reason: 'failed' })).toBe(idle);
    expect(run(idle, { type: 'receipt', result: 'confirmed' })).toBe(idle);

    const signing: TransactionStatus = { kind: 'signing' };
    expect(run(signing, { type: 'receipt', result: 'confirmed' })).toBe(signing);
    const pending: TransactionStatus = { kind: 'pending', hash: HASH };
    expect(run(pending, { type: 'stopped', reason: 'failed' })).toBe(pending);
  });
});
