import type { ReactNode } from 'react';

export type NavigationVariant = 'docked' | 'floating';

/** Fill of the navigation chrome: opaque, or translucent with a backdrop blur. */
export type NavigationSurface = 'solid' | 'glass';

/** Whether labels show; hidden ones stay as accessible names. */
export type NavigationLabels = 'visible' | 'hidden';

/** Whether icons show, or only words. */
export type NavigationIcons = 'visible' | 'hidden';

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
  /**
   * The heading the item has in a list, together with the others that name it. The
   * bars show no headings.
   */
  group?: string;
  /**
   * What waits for the reader there, such as a count, with words for screen readers.
   * An empty one does not show.
   */
  badge?: ReactNode;
}

/** A button of the navigation that leads nowhere, such as the theme toggle. */
export interface NavTool {
  /** Tells the tools apart. It stays the same while the label changes. */
  id: string;
  /** Accessible name. It may change with what a press does. */
  label: string;
  /** An icon element. Where it is shown decides its size. */
  icon: ReactNode;
  /** A word for the tool, shown beside the icon or in place of it. */
  text: ReactNode;
  onPress: () => void;
}

export interface NavigationVariantProps {
  /** Visual treatment of the navigation chrome (defaults to `docked`). */
  variant?: NavigationVariant;
  /** Fill of the navigation chrome (defaults to `solid`). */
  surface?: NavigationSurface;
}

/** What both bars take. Give them the same, or each its own. */
export interface NavigationProps extends NavigationVariantProps {
  items: NavItem[];
  /** Labels of the tabs (defaults to `visible`). Without icons they always show. */
  labels?: NavigationLabels;
  /** Icons of the tabs, the menu and the tools (defaults to `visible`). */
  icons?: NavigationIcons;
  /**
   * Whether a floating bar slides away while the page scrolls down (defaults to
   * `true`). It returns on scroll up, near either end of the page and when focus
   * enters it.
   */
  hideOnScroll?: boolean;
}

export interface BottomNavProps extends NavigationProps {
  /**
   * Shown above the items of the menu, such as who is signed in. The menu then
   * has its button even when every item has a tab.
   */
  menuHeader?: ReactNode;
  /**
   * Words beside the icons of the tools (defaults to `hidden`). Without icons
   * they always show.
   */
  toolLabels?: NavigationLabels;
  /**
   * `hideOnScroll` for the tools from `sm` up, where they are alone in the corner
   * (defaults to `false`). On a phone they go with the bar.
   */
  toolsHideOnScroll?: boolean;
}

export interface ToolbarProps extends NavigationProps {
  /**
   * How many tabs show in full (defaults to 3). A part of the next one shows too,
   * so that the rest is seen to be there, and the tabs scroll sideways.
   * `Infinity` lets the bar grow as wide as the page.
   */
  visibleTabs?: number;
  /**
   * Shown at the end of the bar, such as the picture of who is signed in. Keep it
   * small: the tabs give way to it.
   */
  end?: ReactNode;
}
