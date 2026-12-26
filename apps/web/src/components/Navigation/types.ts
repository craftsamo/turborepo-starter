import type { ReactNode } from 'react';

export type NavigationVariant = 'docked' | 'floating';

/** Fill of the navigation chrome: opaque, or translucent with a backdrop blur. */
export type NavigationSurface = 'solid' | 'glass';

/** A place the navigation leads to. */
export interface NavItem {
  /** Visible label and accessible name. */
  label: string;
  /** Destination. Internal routes drive the active state. */
  href: string;
  /** An icon element. Where it is shown decides its size. */
  icon: ReactNode;
  /** External links open in a new tab and never mark as active. */
  external?: boolean;
}

/** A button of the navigation that leads nowhere, such as the theme toggle. */
export interface NavTool {
  /** Accessible name. */
  label: string;
  /** An icon element. Where it is shown decides its size. */
  icon: ReactNode;
  onPress: () => void;
}

export interface NavigationVariantProps {
  /** Visual treatment of the navigation chrome. */
  variant?: NavigationVariant;
  /** Fill of the navigation chrome (defaults to `solid`). */
  surface?: NavigationSurface;
}

export interface NavigationProps extends NavigationVariantProps {
  items: NavItem[];
}

/** Whether the bottom bar's tabs show their text labels; hidden labels stay as accessible names. */
export type NavigationLabels = 'visible' | 'hidden';

export interface BottomNavProps extends NavigationProps {
  /** Tab labels (defaults to `visible`). */
  labels?: NavigationLabels;
}
