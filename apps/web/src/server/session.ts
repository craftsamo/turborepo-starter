import 'server-only';
import { cache } from 'react';
import type { User } from '@/types/user';

/**
 * Who is signed in. The starter has no sign-in, so this is always the same person; a real one checks
 * the session here and sends anyone without one to the sign-in page. Every query asks it before it
 * reads, since a layout does not run again on every navigation. It runs once per request.
 */
export const requireUser = cache(async (): Promise<User> => {
  return { name: 'Demo user', email: 'demo@example.com' };
});
