import type { LayoutProps } from '@workspace/types/web';
import { BottomNav, navItems, Toolbar, type NavigationProps } from '@/components/Navigation';

/**
 * What both bars have in common, here system-style glass over the page, like the
 * tab bars of iOS and iPadOS. Each can also have its own: see their props for the
 * other forms.
 */
const look: Omit<NavigationProps, 'items'> = {
  variant: 'floating',
  surface: 'glass',
  labels: 'visible',
  icons: 'visible',
};

/**
 * Layout for the main app route group.
 *
 * Owns the page chrome as an app shell: a fixed-height flex column that never
 * scrolls, with the `Toolbar` at the top on every viewport and the `BottomNav`
 * at the bottom, which has the tabs on mobile and only the tools from `sm` up.
 * Each page (or a nested route-group layout) owns the `Screen` between them so it
 * can choose `flow`, `full`, or `snap` behavior and place its `Footer`
 * explicitly. Route groups without chrome (e.g. auth) omit this layout.
 * @param {LayoutProps} props - The layout properties.
 */
export default async function AppLayout(props: LayoutProps) {
  return (
    <div className='flex h-svh flex-col overflow-hidden'>
      <Toolbar items={navItems} {...look} />
      {props.children}
      <BottomNav items={navItems} {...look} />
    </div>
  );
}
