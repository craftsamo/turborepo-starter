'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@workspace/ui/components/button';

/** An address without the order of its search parameters, which is up to what was chosen first. */
function normalize(address: string): string {
  const url = new URL(address, window.location.href);
  url.searchParams.sort();
  return url.href;
}

/** Whether going back leads to an address. Where the browser cannot tell, it counts as not. */
function isBefore(href: string): boolean {
  const { navigation } = window;
  const before = navigation?.entries()[(navigation.currentEntry?.index ?? 0) - 1]?.url;
  return !!before && normalize(before) === normalize(href);
}

/**
 * Leads from an order to the list on a phone. A reader who came from there goes back,
 * so that the way back out of the list is as short as it was.
 */
export const BackToList = ({ href }: { href: string }) => {
  const router = useRouter();
  return (
    <Button asChild variant='ghost' size='sm' className='-ml-2.5 self-start md:hidden'>
      <Link
        href={href}
        scroll={false}
        onNavigate={(event) => {
          if (!isBefore(href)) return;
          event.preventDefault();
          router.back();
        }}
      >
        <ArrowLeft aria-hidden='true' />
        Orders
      </Link>
    </Button>
  );
};
