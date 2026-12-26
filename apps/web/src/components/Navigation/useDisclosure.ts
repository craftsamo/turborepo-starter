'use client';

import { useEffect, useId, useRef, useState, type SyntheticEvent } from 'react';
import { usePathname } from '@/i18n/navigation';

/**
 * Something that opens out of a button, and all that closes it again: Escape, a
 * press or the focus going outside of `root`, another page, and, with `media`, a
 * screen that starts or stops matching it.
 *
 * It is a disclosure and no dialog: the page stays reachable. Put the content
 * after the button in the markup, so that the keyboard goes from one into the
 * other.
 */
export const useDisclosure = (media?: string) => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const insideRef = useRef<Event>(null);
  const contentId = useId();
  const pathname = usePathname();

  const close = () => {
    // What has the focus in the content goes away with it, so the button that
    // stays takes it.
    if (contentRef.current?.contains(document.activeElement)) buttonRef.current?.focus();
    setOpen(false);
  };

  // Going back or forward changes the page without a press in here.
  useEffect(() => close(), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      // A dropdown that is open in here takes its own Escape.
      if (event.key === 'Escape' && !event.defaultPrevented) close();
    };
    const onOutside = (event: Event) => {
      if (event !== insideRef.current) setOpen(false);
    };
    const query = media === undefined ? undefined : window.matchMedia(media);
    const onMedia = () => setOpen(false);

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    query?.addEventListener('change', onMedia);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
      query?.removeEventListener('change', onMedia);
    };
  }, [open, media]);

  // What a dropdown in here opens is elsewhere in the DOM, but React passes its
  // events through here all the same.
  const noteInside = (event: SyntheticEvent) => {
    insideRef.current = event.nativeEvent;
  };

  return {
    open,
    close,
    /** Props of the element around the button and what opens. */
    root: { onPointerDownCapture: noteInside, onFocusCapture: noteInside },
    /** Props of the button. */
    button: {
      ref: buttonRef,
      'aria-expanded': open,
      'aria-controls': contentId,
      onClick: () => (open ? close() : setOpen(true)),
    },
    /** Props of what opens. */
    content: { ref: contentRef, id: contentId, inert: !open },
  };
};

export type Disclosure = ReturnType<typeof useDisclosure>;
