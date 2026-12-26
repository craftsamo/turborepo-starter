'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@workspace/ui/lib/utils';

interface TabRowProps {
  /** What the current tab is known by. The row scrolls to it when this changes. */
  current?: string;
  children: ReactNode;
  className?: string;
}

const arrows = [
  { side: 'before', Icon: ChevronLeft, direction: -1, className: 'left-0' },
  { side: 'after', Icon: ChevronRight, direction: 1, className: 'right-0' },
] as const;

/**
 * A row of tabs that scrolls sideways when its bar has no room for all of them.
 * Past an edge where it goes on the tabs fade, and an arrow there scrolls to
 * them. A finger, the wheel and the keyboard scroll it too, so the arrows are for
 * the eyes and the mouse alone.
 */
export const TabRow = ({ current, children, className }: TabRowProps) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const [more, setMore] = useState({ before: false, after: false });

  const look = () => {
    const { scrollLeft, scrollWidth, clientWidth } = rowRef.current!;
    const before = scrollLeft > 1;
    const after = scrollLeft < scrollWidth - clientWidth - 1;
    setMore((now) => (now.before === before && now.after === after ? now : { before, after }));
  };

  // The tabs may be others than before, without any box having another size.
  useEffect(look);

  useEffect(() => {
    const row = rowRef.current!;
    // The wheel of a mouse only turns up and down. With Ctrl it zooms, as a
    // pinch on a trackpad does.
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.deltaX !== 0 || row.scrollWidth <= row.clientWidth) return;
      event.preventDefault();
      row.scrollBy({ left: event.deltaY, behavior: 'instant' });
    };
    const size = new ResizeObserver(look);

    size.observe(row);
    size.observe(row.firstElementChild!);
    row.addEventListener('scroll', look, { passive: true });
    row.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      size.disconnect();
      row.removeEventListener('scroll', look);
      row.removeEventListener('wheel', onWheel);
    };
  }, []);

  useEffect(() => {
    const row = rowRef.current!;
    const tab = row.querySelector('[aria-current]');
    if (tab) {
      const [rowBox, tabBox] = [row.getBoundingClientRect(), tab.getBoundingClientRect()];
      const toMiddle = tabBox.left + tabBox.width / 2 - (rowBox.left + rowBox.width / 2);
      // At first the row is simply there; after that it is seen to move.
      row.scrollBy({ left: toMiddle, behavior: settled.current ? 'auto' : 'instant' });
    }
    settled.current = true;
  }, [current]);

  return (
    <div className={cn('relative min-w-0', className)}>
      {/* Of the width a side fades over, the outer half is clear and has the arrow. */}
      <div
        ref={rowRef}
        data-slot='tab-row'
        className={cn(
          'no-scrollbar overflow-x-auto overscroll-x-contain pl-6 [mask-image:linear-gradient(to_right,transparent_calc(var(--before)/2),black_var(--before),black_calc(100%-var(--after)),transparent_calc(100%-var(--after)/2))] motion-safe:scroll-smooth',
          more.before ? '[--before:2.5rem]' : '[--before:0px]',
          more.after ? '[--after:2.5rem]' : '[--after:0px]',
        )}
      >
        {children}
      </div>
      {arrows.map(({ side, Icon, direction, className: place }) => (
        <button
          key={side}
          type='button'
          tabIndex={-1}
          aria-hidden='true'
          // A press would give it the focus, which must not go where it is hidden.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            const row = rowRef.current!;
            row.scrollBy({ left: direction * row.clientWidth * 0.6 });
          }}
          className={cn(
            'absolute inset-y-0 grid w-6 place-items-center text-muted-foreground transition-[color,opacity] hover:text-foreground',
            place,
            !more[side] && 'pointer-events-none opacity-0',
          )}
        >
          <Icon className='size-4' />
        </button>
      ))}
    </div>
  );
};
