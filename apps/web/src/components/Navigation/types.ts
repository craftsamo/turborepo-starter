import type { ReactNode } from 'react';

export type NavigationVariant = 'docked' | 'floating';

/** Fill of the navigation chrome: opaque, or translucent with a backdrop blur. */
export type NavigationSurface = 'solid' | 'glass';

/** Whether labels show; hidden ones stay as accessible names. */
export type NavigationLabels = 'visible' | 'hidden';

/** A place the navigation leads to. */
export interface NavItem {
  /**
   * Visible label and accessible name. A word or two, since it also has to fit
   * under an icon.
   */
  label: string;
  /** Destination. Internal routes drive the current state. */
  href: string;
  /** An icon element. Where it is shown decides its size. */
  icon: ReactNode;
  /**
   * Gives the item a tab on a phone, whose bar has room for four; when no item
   * asks for one, the first four have them. The menu there and the top bar have
   * every item.
   */
  primary?: boolean;
  /** External links open in a new tab and are never current. */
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
  /** Visual treatment of the navigation chrome (defaults to `docked`). */
  variant?: NavigationVariant;
  /** Fill of the navigation chrome (defaults to `solid`). */
  surface?: NavigationSurface;
}

export interface NavigationProps extends NavigationVariantProps {
  items: NavItem[];
}

export interface BottomNavProps extends NavigationProps {
  /** Labels of the tabs (defaults to `visible`). */
  labels?: NavigationLabels;
  /**
   * Shown above the items of the menu, such as who is signed in. The menu then
   * has its button even when every item has a tab.
   */
  menuHeader?: ReactNode;
}
