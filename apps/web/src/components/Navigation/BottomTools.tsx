import { cn } from '@workspace/ui/lib/utils';
import { RoundButton } from './RoundButton';
import { navigationSurfaceVariants } from './styles';
import type { NavigationSurface, NavTool } from './types';

interface BottomToolsProps {
  tools: NavTool[];
  /** The fill of the bar they belong to. */
  surface: NavigationSurface;
  /** Puts them into a docked bar, on whose surface they lie on a phone. */
  docked: boolean;
}

/** The tools of the navigation, a round button each. */
export const BottomTools = ({ tools, surface, docked }: BottomToolsProps) => {
  const own = navigationSurfaceVariants({ variant: 'floating', surface });
  return (
    <div data-slot='nav-tools' className='flex gap-2'>
      {tools.map(({ label, icon, onPress }) => (
        <RoundButton
          key={label}
          aria-label={label}
          onClick={onPress}
          surface={cn(own, docked && 'max-sm:hidden')}
        >
          {icon}
        </RoundButton>
      ))}
    </div>
  );
};
