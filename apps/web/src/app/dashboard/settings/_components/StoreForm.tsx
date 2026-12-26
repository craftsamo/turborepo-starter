'use client';

import { useActionState, useEffect, useRef, useState, type ReactNode } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { Button } from '@workspace/ui/components/button';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@workspace/ui/components/field';
import { Input } from '@workspace/ui/components/input';
import { toast } from '@workspace/ui/components/sonner';
import { Textarea } from '@workspace/ui/components/textarea';
import { HStack } from '@/components';
import type { Order } from '@/types/order';
import { STORE_LIMITS, type Store } from '@/types/store';
import { Receipt } from '../../_components';
import { saveSettings, type SettingsState } from '../actions';

interface FieldNoteProps {
  /** The control is described by it. */
  id: string;
  /** What is wrong with what was entered. */
  error?: string;
  /** What the field is for. */
  children: ReactNode;
}

/** Below a field stands what it is for, or what is wrong with it. */
const FieldNote = ({ id, error, children }: FieldNoteProps) =>
  error ? (
    <FieldError id={id}>{error}</FieldError>
  ) : (
    <FieldDescription id={id}>{children}</FieldDescription>
  );

/** Saves the settings. When that fails, the form is still there with all that was typed. */
async function save(previous: SettingsState, form: FormData): Promise<SettingsState> {
  try {
    return await saveSettings(previous, form);
  } catch (error) {
    unstable_rethrow(error); // Next.js redirects by an error, such as to a sign-in page.
    toast.error('The settings could not be saved. Try again.');
    return previous;
  }
}

interface StoreFormProps {
  store: Store;
  /** What the receipt is of. A store without orders has none to show. */
  order?: Order;
}

/**
 * The form for what customers read of the store, beside a receipt that shows it while
 * the reader types.
 */
export const StoreForm = ({ store, order }: StoreFormProps) => {
  const [{ errors, saved }, action, isPending] = useActionState(save, { errors: {} });
  const [draft, setDraft] = useState(store);
  const form = useRef<HTMLFormElement>(null);
  const change = (part: Partial<Store>) => setDraft((before) => ({ ...before, ...part }));

  // The first field that is wrong gets the focus.
  useEffect(() => {
    form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
  }, [errors]);

  // The note goes as soon as the form says something else than what was saved.
  const isSaved = saved?.name === draft.name.trim() && saved.message === draft.message.trim();

  return (
    <div className='grid grid-cols-1 items-start gap-10 md:grid-cols-2'>
      <form ref={form} action={action} noValidate className='max-w-md'>
        <FieldGroup>
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor='store-name'>Store name</FieldLabel>
            <Input
              id='store-name'
              name='name'
              value={draft.name}
              onChange={(event) => change({ name: event.target.value })}
              maxLength={STORE_LIMITS.name}
              autoComplete='organization'
              aria-describedby='store-name-note'
              aria-invalid={!!errors.name}
              className='pointer-coarse:h-11'
            />
            <FieldNote id='store-name-note' error={errors.name}>
              At the top of every receipt.
            </FieldNote>
          </Field>
          <Field data-invalid={!!errors.message}>
            <FieldLabel htmlFor='store-message'>Message</FieldLabel>
            <Textarea
              id='store-message'
              name='message'
              value={draft.message}
              onChange={(event) => change({ message: event.target.value })}
              maxLength={STORE_LIMITS.message}
              rows={3}
              aria-describedby='store-message-note'
              aria-invalid={!!errors.message}
              className='min-h-20 resize-none'
            />
            <FieldNote id='store-message-note' error={errors.message}>
              Under the total. {STORE_LIMITS.message - draft.message.length} characters left.
            </FieldNote>
          </Field>
          <HStack>
            {/* Not disabled meanwhile, since that would take the focus from it. */}
            <Button type='submit'>{isPending ? 'Saving…' : 'Save'}</Button>
            <p role='status' className='text-sm text-muted-foreground'>
              {isSaved && 'Saved. Every receipt has it from now on.'}
            </p>
          </HStack>
        </FieldGroup>
      </form>
      {order && <Receipt store={{ ...draft, name: draft.name || 'Your store' }} order={order} />}
    </div>
  );
};
