import type { ComponentProps, ReactNode } from 'react';
import { cva } from 'class-variance-authority';
import { useTranslations } from 'next-intl';
import { cn } from '@workspace/ui/lib/utils';
import { RoundButton } from './RoundButton';
import { currentText, navigationSurfaceVariants, timing } from './styles';
import type { NavigationVariant, NavigationVariantProps } from './types';

/** Dims the page under the open menu. A press on it closes the menu. */
export const Scrim = ({ open, onPress }: { open: boolean; onPress: () => void }) => (
  <div
    data-slot='nav-scrim'
    aria-hidden='true'
    onClick={onPress}
    className={cn(
      'fixed inset-0 bg-black/20 transition-opacity sm:hidden dark:bg-black/50',
      timing,
      !open && 'pointer-events-none opacity-0',
    )}
  />
);

interface MenuButtonProps extends ComponentProps<'button'>, Required<NavigationVariantProps> {
  /** Whether the current page is one of those only the menu has. */
  current: boolean;
}

/**
 * Opens the menu and is its × while it is open. It lies above a floating bar, so
 * it moves down into the corner of the menu, and its glass melts into that of the
 * menu; a docked bar has it in its row, where it stays.
 */
export const MenuButton = ({ variant, surface, current, ...props }: MenuButtonProps) => {
  const t = useTranslations('navigation');
  const floating = variant === 'floating';
  return (
    <RoundButton
      aria-label={t('menu')}
      surface={cn(
        floating && navigationSurfaceVariants({ variant, surface }),
        'transition-opacity group-data-open/bar:opacity-0',
        timing,
      )}
      className={cn(
        'transition-[translate,scale,color] sm:hidden',
        timing,
        floating &&
          'group-data-open/bar:-translate-x-3 group-data-open/bar:translate-y-[calc(var(--bar)-0.25rem)]',
        current && currentText,
      )}
      {...props}
    >
      <span
        aria-hidden='true'
        className={cn(
          'absolute -inset-3 rounded-full bg-foreground/[0.07] opacity-0 transition-opacity group-data-open/bar:opacity-100',
          timing,
        )}
      />
      {/* Two lines that cross into a ×. */}
      <svg
        viewBox='0 0 24 24'
        fill='none'
        stroke='currentColor'
        strokeWidth='2'
        strokeLinecap='round'
        aria-hidden='true'
        className='[&_path]:origin-center [&_path]:transition-[translate,rotate] [&_path]:duration-350 [&_path]:[transform-box:fill-box] motion-reduce:[&_path]:transition-none'
      >
        <path
          d='M5 9h14'
          className='group-data-open/bar:translate-y-[3px] group-data-open/bar:rotate-45'
        />
        <path
          d='M5 15h14'
          className='group-data-open/bar:-translate-y-[3px] group-data-open/bar:-rotate-45'
        />
      </svg>
    </RoundButton>
  );
};

const groundVariants = cva(
  'pointer-events-auto absolute inset-x-0 bottom-0 flex flex-col justify-end overflow-hidden sm:hidden',
  {
    variants: {
      variant: {
        docked: 'min-h-full border-t',
        /** The corners are those of the bar: half its height at most. */
        floating: 'min-h-(--bar) rounded-[2.125rem]',
      } satisfies Record<NavigationVariant, string>,
    },
  },
);

interface BottomMenuProps extends Required<NavigationVariantProps> {
  /** Shown above the list. */
  header?: ReactNode;
  /** The list, which scrolls when the screen is too low for it. */
  children: ReactNode;
  /** Props of what the menu button opens. */
  content: ComponentProps<'div'>;
}

/**
 * The ground of the bottom bar, which grows upwards into the menu. The tabs and
 * the buttons lie over it.
 */
export const BottomMenu = ({ variant, surface, header, children, content }: BottomMenuProps) => (
  <div
    data-slot='bottom-menu'
    className={cn(navigationSurfaceVariants({ variant, surface }), groundVariants({ variant }))}
  >
    {/* A list is read, not glanced at, so its ground lets less of the page through. */}
    <div
      aria-hidden='true'
      className={cn(
        'absolute inset-0 bg-card opacity-0 transition-opacity group-data-open/bar:opacity-80',
        timing,
      )}
    />
    {/* The row runs from nothing to the height of the menu. While it does, the menu keeps its own
        height and stays at the bottom, and the ground clips it. */}
    <div
      className={cn(
        'relative grid grid-cols-1 grid-rows-[0fr] content-end transition-[grid-template-rows] group-data-open/bar:grid-rows-[1fr]',
        timing,
      )}
    >
      <div {...content} className='flex min-h-0 flex-col justify-end'>
        {/* It comes when the tabs have gone. The button that opened it moves away, so for a moment
            it takes no presses: a second one would land on a row. */}
        <div className='pointer-events-none flex max-h-[calc(100svh-2rem-2px-env(safe-area-inset-top)-env(safe-area-inset-bottom))] shrink-0 flex-col opacity-0 transition-opacity duration-100 group-data-open/bar:pointer-events-auto group-data-open/bar:opacity-100 group-data-open/bar:[transition:opacity_200ms_75ms,pointer-events_0s_350ms_allow-discrete]'>
          {header && <div className='shrink-0 px-5 pt-5'>{header}</div>}
          {children}
          {/* The line of the button that closes it. */}
          <div
            className={cn(
              'shrink-0',
              variant === 'floating' ? 'h-14' : 'h-[calc(3rem+env(safe-area-inset-bottom))]',
            )}
          />
        </div>
      </div>
    </div>
  </div>
);
