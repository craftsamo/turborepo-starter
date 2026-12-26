'use client';

import { useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@workspace/ui/components/input-group';
import { Spinner } from '@workspace/ui/components/spinner';
import { useHrefWith } from '../../_components';
import { LIST_PARAMS, MAX_SEARCH_LENGTH } from '../_utils';

/** Searches while the reader types. What is searched for is kept in the address. */
export const OrderSearch = () => {
  const router = useRouter();
  const hrefWith = useHrefWith();
  const [isPending, startTransition] = useTransition();

  // While the reader types, the field is ahead of the address, which also leaves out a space at the
  // end. Otherwise it says what the list was searched for, as on the way back.
  const search = useSearchParams().get('q') ?? '';
  const [text, setText] = useState(search);
  if (!isPending && text.trim() !== search.trim()) setText(search);

  const change = (next: string) => {
    setText(next);
    const href = hrefWith({ q: next.trim() || undefined }, LIST_PARAMS);
    startTransition(() => router.replace(href, { scroll: false }));
  };

  // The heading reads out what was found, so the spinner has nothing to say.
  const Icon = isPending ? Spinner : Search;
  return (
    <search>
      <InputGroup className='h-10 rounded-full pointer-coarse:h-11'>
        <InputGroupInput
          type='search'
          aria-label='Search orders'
          value={text}
          onChange={(event) => change(event.target.value)}
          placeholder='Name, item or number'
          maxLength={MAX_SEARCH_LENGTH}
          autoComplete='off'
          className='pr-4'
        />
        <InputGroupAddon className='pl-3.5'>
          <Icon aria-hidden='true' className='motion-reduce:animate-none' />
        </InputGroupAddon>
      </InputGroup>
    </search>
  );
};
