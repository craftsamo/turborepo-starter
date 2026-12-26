'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { withParams } from '../_utils';

/**
 * Makes addresses of the current page with other search parameters. One that is set to
 * undefined goes, and so do those named in `without`.
 */
export function useHrefWith() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  return (changes: Record<string, string | undefined>, without: readonly string[] = []) => {
    const params = new URLSearchParams(searchParams);
    for (const name of without) params.delete(name);
    for (const [name, value] of Object.entries(changes)) {
      if (value === undefined) params.delete(name);
      else params.set(name, value);
    }
    return withParams(pathname, params);
  };
}
