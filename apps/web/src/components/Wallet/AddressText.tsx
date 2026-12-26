import type { Address } from 'viem';
import { shortenAddress } from '@/lib/address';

/** An address as people read it: shortened, with the full one in the tooltip and for screen readers. */
export function AddressText({ address }: { address: Address }) {
  return (
    <p className='font-mono' title={address}>
      <span aria-hidden='true'>{shortenAddress(address)}</span>
      <span className='sr-only'>{address}</span>
    </p>
  );
}
