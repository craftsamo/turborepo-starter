'use client';

import { useEffect, useState } from 'react';

/** Scroll distance (px) in one direction before the bar reacts, so jitter does not toggle it. */
const SCROLL_THRESHOLD = 8;
/** Near the top or the end of the page the bar always shows. */
const EDGE_MARGIN = 48;

/**
 * Whether a floating bar should be hidden: it slides away while the reader
 * scrolls a `Screen` down and comes back on any scroll up, near the top and at the
 * end of it (so the footer is never left alone). It starts over when `key` (the
 * pathname) changes, and when the first `Screen` gets another size, as it does
 * where a second one takes its place.
 */
export const useHideOnScroll = (key: string) => {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const lastTops = new WeakMap<Element, number>();
    // A page need not begin at its top. How far down it does is no scrolling yet.
    for (const screen of document.querySelectorAll('[data-mode]')) {
      lastTops.set(screen, screen.scrollTop);
    }

    const onScroll = ({ target }: Event) => {
      if (!(target instanceof HTMLElement) || target.dataset.mode === undefined) return;
      const top = target.scrollTop;
      const atTop = top < EDGE_MARGIN;
      const atEnd = top + target.clientHeight >= target.scrollHeight - EDGE_MARGIN;
      const delta = top - (lastTops.get(target) ?? 0);

      if (atTop || atEnd) {
        setHidden(false);
        lastTops.set(target, top);
      } else if (Math.abs(delta) >= SCROLL_THRESHOLD) {
        setHidden(delta > 0);
        lastTops.set(target, top);
      }
    };

    setHidden(false);
    const size = new ResizeObserver(() => setHidden(false));
    const screen = document.querySelector('[data-mode]');
    if (screen) size.observe(screen);
    // A scroll does not bubble, but it can be caught on its way down.
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      size.disconnect();
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [key]);

  return { hidden, show: () => setHidden(false) };
};
