import { cn } from '@workspace/ui/lib/utils';
import { currentFill, currentText, timing } from './styles';

/**
 * Classes of the current tab, which `CurrentPill` follows. Where a browser
 * cannot tie the two together, the tab has the fill itself.
 */
export const pillTab = cn(
  currentText,
  currentFill,
  '[anchor-name:--current-tab] supports-[anchor-name:--a]:bg-transparent dark:supports-[anchor-name:--a]:bg-transparent',
);

/** For the positioned element that has both the pill and the tabs. */
export const pillScope = '[anchor-scope:--current-tab]';

/**
 * The inset pill under the current tab. Its edges are tied to those of the tab
 * with `pillTab`, so it slides when another one becomes current. Put it before
 * the tabs, and give those a position so that they lie over it.
 */
export const CurrentPill = ({ shown }: { shown: boolean }) => (
  <span
    data-slot='current-pill'
    aria-hidden='true'
    className={cn(
      'absolute top-[anchor(top)] right-[anchor(right)] bottom-[anchor(bottom)] left-[anchor(left)] hidden rounded-full transition-[top,right,bottom,left] [position-anchor:--current-tab]',
      currentFill,
      timing,
      shown && 'supports-[anchor-name:--a]:block',
    )}
  />
);
