'use server';

import { saveStore } from '@/server/store';
import { STORE_LIMITS, type Store } from '@/types/store';

export interface SettingsState {
  /** What is wrong with a field, by its name. */
  errors: Partial<Record<keyof Store, string>>;
  /** What was saved last. */
  saved?: Store;
}

/** Checks what was sent and saves it. */
export async function saveSettings(
  previous: SettingsState,
  form: FormData,
): Promise<SettingsState> {
  // A form sends a line break as two characters.
  const read = (field: keyof Store) =>
    String(form.get(field) ?? '')
      .replaceAll('\r\n', '\n')
      .trim();
  const store: Store = { name: read('name'), message: read('message') };

  // The form keeps to the limits itself, but anyone can send anything.
  const errors: SettingsState['errors'] = {};
  if (!store.name) errors.name = 'A receipt needs the name of the store.';
  for (const field of ['name', 'message'] as const) {
    const limit = STORE_LIMITS[field];
    if (store[field].length > limit) errors[field] = `At most ${limit} characters fit here.`;
  }
  if (Object.keys(errors).length > 0) return { ...previous, errors };

  await saveStore(store);
  return { errors, saved: store };
}
