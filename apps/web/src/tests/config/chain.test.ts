import { foundry } from 'viem/chains';
import { explorerAddressUrl, explorerTxUrl } from '@/config/chain';

describe('explorer URLs', () => {
  it('links a transaction on Sepolia', () => {
    expect(explorerTxUrl('0xabc')).toBe('https://sepolia.etherscan.io/tx/0xabc');
  });

  it('links an address on Sepolia', () => {
    expect(explorerAddressUrl('0x70997970C51812dc3A010C7d01b50e0d17dc79C8')).toBe(
      'https://sepolia.etherscan.io/address/0x70997970C51812dc3A010C7d01b50e0d17dc79C8',
    );
  });

  it('has no link on a chain without an explorer', () => {
    expect(explorerTxUrl('0xabc', foundry)).toBeUndefined();
    expect(
      explorerAddressUrl('0x70997970C51812dc3A010C7d01b50e0d17dc79C8', foundry),
    ).toBeUndefined();
  });
});
