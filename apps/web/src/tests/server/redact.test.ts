import { HttpRequestError } from 'viem';
import { describeError, redactAddresses, redactUrls } from '@/server/redact';
import { ALICE as ADDRESS } from '../helpers/fixtures';

const ENDPOINT = 'https://rpc.example.test/v2/rpc-key-value';

describe('redactAddresses', () => {
  it('replaces an address wherever it appears', () => {
    expect(redactAddresses(`owner ${ADDRESS} failed`)).toBe('owner [redacted] failed');
  });

  it('ignores a shorter hex string', () => {
    expect(redactAddresses('id 0xabc')).toBe('id 0xabc');
  });
});

describe('redactUrls', () => {
  it('keeps the origin and drops the path that carries the key', () => {
    expect(redactUrls(`URL: ${ENDPOINT}`)).toBe('URL: https://rpc.example.test/[redacted]');
  });

  it.each([
    ['a query', 'https://example.test/api?apikey=secret'],
    ['a query without a path', 'https://example.test?apikey=secret'],
    ['credentials', 'https://user:secret@example.test'],
  ])('drops a key passed as %s', (_label, url) => {
    expect(redactUrls(`see ${url} now`)).toBe('see https://example.test/[redacted] now');
  });

  it('covers a WebSocket endpoint', () => {
    expect(redactUrls('wss://example.test/v2/secret')).toBe('wss://example.test/[redacted]');
  });

  it('leaves a bare origin alone and hides what is not a valid URL', () => {
    expect(redactUrls('https://example.test')).toBe('https://example.test');
    expect(redactUrls('http://[secret')).toBe('[redacted]');
  });
});

describe('describeError', () => {
  it('logs neither the RPC key nor the address a viem failure quotes', () => {
    const error = new HttpRequestError({
      body: { method: 'eth_call', params: [{ to: ADDRESS }] },
      status: 401,
      url: ENDPOINT,
    });

    const line = describeError(error);

    expect(error.message).toContain('rpc-key-value');
    expect(line).not.toContain('rpc-key-value');
    expect(line).not.toContain(ADDRESS);
    expect(line).toBe(error.shortMessage);
  });

  it('redacts a plain error too', () => {
    expect(describeError(new Error(`no code at ${ADDRESS}`))).toBe('Error: no code at [redacted]');
  });

  it('survives a thrown value that is not an error', () => {
    expect(describeError('plain string')).toBe('plain string');
  });
});
