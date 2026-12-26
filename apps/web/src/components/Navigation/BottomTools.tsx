'use client';

import type { ComponentProps } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { cn } from '@workspace/ui/lib/utils';
import { RoundButton } from './RoundButton';
import { navigationSurfaceVariants, timing } from './styles';
import type { BottomNavProps, NavigationSurface, NavTool } from './types';
import type { Disclosure } from './useDisclosure';

type ToolLook = Required<Pick<BottomNavProps, 'icons' | 'toolLabels'>>;

const hasText = ({ icons, toolLabels }: ToolLook) => icons === 'hidden' || toolLabels === 'visible';

/** A tool: round with only its icon, else a pill. */
const ToolButton = ({
  tool: { label, icon, text, busy, onPress },
  icons,
  toolLabels,
  className,
  ...props
}: { tool: NavTool } & ToolLook & ComponentProps<typeof RoundButton>) => {
  const showsText = hasText({ icons, toolLabels });
  return (
    <RoundButton
      aria-label={label}
      // Not `disabled`: a disabled button drops keyboard focus to the page while the next
      // document loads.
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      onClick={onPress}
      className={cn(showsText && 'px-4', className)}
      {...props}
    >
      {icons === 'visible' && icon}
      {showsText && text}
    </RoundButton>
  );
};

interface BottomToolsProps extends ToolLook {
  tools: NavTool[];
  /** What opens the tools when there are several. */
  toolbox: Disclosure;
  /** The fill of the bar they belong to. */
  surface: NavigationSurface;
  /** Puts the button into a docked bar, on whose surface it lies on a phone. */
  docked: boolean;
}

/**
 * The tools of the navigation. A single one is there itself; from two on they
 * are stowed behind one button and come out above it, the nearest first.
 */
export const BottomTools = ({
  tools,
  toolbox,
  surface,
  docked,
  icons,
  toolLabels,
}: BottomToolsProps) => {
  const t = useTranslations('navigation');
  const own = navigationSurfaceVariants({ variant: 'floating', surface });
  const button = cn(own, docked && 'max-sm:hidden');
  const [single] = tools;
  if (!single) return null;

  if (tools.length === 1) {
    return (
      <div data-slot='nav-tools' data-wide={hasText({ icons, toolLabels }) || undefined}>
        <ToolButton tool={single} icons={icons} toolLabels={toolLabels} surface={button} />
      </div>
    );
  }

  return (
    <div
      {...toolbox.root}
      data-slot='nav-tools'
      data-open={toolbox.open || undefined}
      className='group/tools relative'
    >
      <RoundButton
        aria-label={t('preferences')}
        surface={button}
        className='z-10'
        {...toolbox.button}
      >
        <SlidersHorizontal
          aria-hidden='true'
          className={cn(
            'transition-[opacity,rotate] group-data-open/tools:rotate-90 group-data-open/tools:opacity-0',
            timing,
          )}
        />
        <X
          aria-hidden='true'
          className={cn(
            'absolute -rotate-90 opacity-0 transition-[opacity,rotate] group-data-open/tools:rotate-0 group-data-open/tools:opacity-100',
            timing,
          )}
        />
      </RoundButton>
      <div
        {...toolbox.content}
        className='absolute right-0 bottom-full flex flex-col items-end gap-2 pb-2'
      >
        {tools.map((tool, index) => (
          <ToolButton
            key={tool.label}
            tool={tool}
            icons={icons}
            toolLabels={toolLabels}
            surface={own}
            style={{ ['--nth' as string]: tools.length - 1 - index }}
            // It only grows and does not fade: a fading element would take the
            // blur of its glass away for that time.
            className={cn(
              'origin-bottom-right translate-y-[calc((var(--nth)+1)*3.25rem)] scale-0 transition-[translate,scale,color] group-data-open/tools:translate-y-0 group-data-open/tools:scale-100 group-data-open/tools:delay-[calc(var(--nth)*40ms)]',
              timing,
            )}
          />
        ))}
      </div>
    </div>
  );
};
