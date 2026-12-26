import { parseEther } from 'viem';
import { formatEth } from '@/lib/ether';

describe('formatEth', () => {
  it.each([
    ['0', '0'],
    ['1', '1'],
    ['1.2345', '1.2345'],
    ['0.000001', '0.000001'],
    ['1234.5', '1234.5'],
  ])('shows %s ETH as %s', (ether, shown) => {
    expect(formatEth(parseEther(ether))).toBe(shown);
  });

  it('cuts after six decimals instead of rounding', () => {
    expect(formatEth(parseEther('0.9999999'))).toBe('0.999999');
    expect(formatEth(parseEther('2.0000009'))).toBe('2');
  });

  it('says when a positive amount is too small to show', () => {
    expect(formatEth(1n)).toBe('<0.000001');
    expect(formatEth(parseEther('0.0000009'))).toBe('<0.000001');
  });
});
