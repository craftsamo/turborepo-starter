import { hasLocale } from 'next-intl';
import { setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import type { LayoutProps } from '@workspace/types/web';
import { BottomNav, getNavItems, Toolbar, type NavigationProps } from '@/components/Navigation';
import { routing } from '@/i18n/routing';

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
export default async function AppLayout(props: LayoutProps<{ locale: string }>) {
  const { locale } = await props.params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // This layout renders without waiting for the root one, and translating before the locale is
  // set would make every page dynamic.
  setRequestLocale(locale);
  const items = await getNavItems();

  return (
    <div className='flex h-svh flex-col overflow-hidden'>
      <Toolbar items={items} {...look} />
      {props.children}
      {/* The language tool must be readable by someone who cannot read the current language,
          which an icon alone does not do. */}
      <BottomNav items={items} {...look} toolLabels='visible' />
    </div>
  );
}
