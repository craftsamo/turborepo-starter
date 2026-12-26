'use client';

import { startTransition, useOptimistic } from 'react';
import { usePathname, useRouter } from '@/i18n/navigation';

/**
 * The path whose tab is marked. From a press on, that is where the press leads,
 * so a tab answers at once and not only when its page has come. When the page
 * does not come after all, it is the old path again.
 */
export const useActivePath = () => {
  const router = useRouter();
  const [path, setPath] = useOptimistic(usePathname());

  /** Makes the `onNavigate` of the link to `href`. */
  const goTo = (href: string) => (event: { preventDefault: () => void }) => {
    event.preventDefault();
    startTransition(() => {
      setPath(href);
      router.push(href);
    });
  };

  return { path, goTo };
};
