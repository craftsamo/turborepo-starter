import 'server-only';
import type { Store } from '@/types/store';
import { readChanges, writeChanges } from './changes';
import { requireUser } from './session';

const SAMPLE_STORE: Store = {
  name: 'Marginalia',
  message: 'Thank you for writing by hand.',
};

export async function getStore(): Promise<Store> {
  await requireUser();
  return (await readChanges()).store ?? SAMPLE_STORE;
}

export async function saveStore(store: Store): Promise<void> {
  await requireUser();
  await writeChanges({ store });
}
