import { getClientIP } from '../../lib/clientIp';

describe('getClientIP', () => {
  it.each<[string, Record<string, string>, string]>([
    [
      'the last x-forwarded-for entry, trimmed, over the other headers',
      {
        'x-forwarded-for': '192.0.2.1, 192.0.2.2 ,  203.0.113.1  ',
        'x-real-ip': '203.0.113.2',
        'cf-connecting-ip': '203.0.113.3',
      },
      '203.0.113.1',
    ],
    ['a single x-forwarded-for value', { 'x-forwarded-for': '203.0.113.1' }, '203.0.113.1'],
    [
      'x-real-ip when the last x-forwarded-for entry is blank',
      { 'x-forwarded-for': '192.0.2.1, ', 'x-real-ip': '  203.0.113.2  ' },
      '203.0.113.2',
    ],
    [
      'x-real-ip over cf-connecting-ip',
      { 'x-real-ip': '203.0.113.2', 'cf-connecting-ip': '203.0.113.3' },
      '203.0.113.2',
    ],
    [
      'cf-connecting-ip when x-real-ip is blank',
      { 'x-real-ip': '   ', 'cf-connecting-ip': '  203.0.113.3  ' },
      '203.0.113.3',
    ],
    ['unknown for a blank cf-connecting-ip alone', { 'cf-connecting-ip': '   ' }, 'unknown'],
    ['unknown without headers', {}, 'unknown'],
  ])('returns %s', (_label, headers, expected) => {
    expect(getClientIP(new Headers(headers))).toBe(expected);
  });

  it('keeps the address when only what precedes the last entry changes', () => {
    const addresses = ['192.0.2.1', '192.0.2.2', '192.0.2.3, 192.0.2.4'].map((sent) =>
      getClientIP(new Headers({ 'x-forwarded-for': `${sent}, 203.0.113.1` })),
    );

    expect(addresses).toEqual(['203.0.113.1', '203.0.113.1', '203.0.113.1']);
  });
});
