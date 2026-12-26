import type { ComponentProps, ElementType } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@workspace/ui/lib/utils';

const screenVariants = cva(
  "flex min-h-0 flex-1 flex-col after:block after:h-[var(--bottom-nav-clearance,0px)] after:shrink-0 has-[[data-slot=section]]:after:snap-end after:content-[''] has-[>[data-slot=footer]:last-child]:after:hidden",
  {
    variants: {
      mode: {
        /** Natural-height sections with normal internal scrolling (default). */
        flow: 'overflow-y-auto scroll-pt-[var(--top-nav-clearance,0px)] before:block before:h-[var(--top-nav-clearance,0px)] before:shrink-0',
        /** Full-height sections with normal internal scrolling. */
        full: 'overflow-y-auto',
        /** Full-height sections with mandatory vertical snap scrolling. */
        snap: 'overflow-y-auto snap-y snap-mandatory',
      },
      /** Smooth-scroll between anchors/snap points. */
      smooth: { true: 'scroll-smooth' },
      /** Visually hide the scrollbar while keeping the area scrollable. */
      hideScrollbar: { true: 'no-scrollbar' },
    },
    defaultVariants: {
      mode: 'flow',
    },
  },
);

type ScreenProps = ComponentProps<'main'> &
  VariantProps<typeof screenVariants> & {
    /** Tag to render, for one of several regions that a page puts into its `main`. */
    as?: ElementType;
  };

/**
 * Page scroll region that owns vertical scrolling and section behavior.
 *
 * It fills the app-shell frame (the route-group layout's `h-svh` flex column)
 * as a `flex-1` child and scrolls internally, so the chrome around it (toolbar,
 * bottom nav) stays pinned. It is itself a flex column, so a `flex-1` page
 * child fills the space above the footer. A trailing spacer as tall as
 * `--bottom-nav-clearance` (zero unless something of the navigation overlays the
 * end of the page) keeps final content clear of it; when the page ends with a
 * `Footer`, the footer takes the clearance itself and the spacer is skipped. In
 * `snap` mode the spacer is also a snap point, so the true end stays reachable,
 * but only once a `Section` has arrived: as the only snap point of a page still
 * loading, it would hold the browser and the page would open at its end.
 * In `flow` mode a leading spacer as tall as `--top-nav-clearance` does the same
 * for a floating top bar; in the other modes a `Section` fills the region under
 * it, and the section's own padding keeps its content clear.
 * Every app page (the 404 document is the exception) roots its tree here.
 * `mode` defaults to natural document flow; `full` and `snap` make descendant
 * `Section` primitives fill this region, with `snap` also enabling mandatory
 * scroll snapping.
 */
export const Screen = ({
  as: Tag = 'main',
  mode,
  smooth,
  hideScrollbar,
  className,
  ...props
}: ScreenProps) => (
  <Tag
    data-mode={mode ?? 'flow'}
    className={cn('group/screen', screenVariants({ mode, smooth, hideScrollbar }), className)}
    {...props}
  />
);
