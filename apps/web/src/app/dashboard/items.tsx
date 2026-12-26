import { Suspense } from 'react';
import { ChartSpline, GalleryVerticalEnd, Github, Home, Package, Settings } from 'lucide-react';
import type { NavItem } from '@/components/Navigation';
import { OrdersToShip } from './_components/OrdersToShip';

/**
 * Where the navigation of the dashboard leads. A phone has tabs for the ones marked
 * `primary`, four at most, and a menu with all of them; the sidebar has them under
 * the headings of their groups.
 */
export const dashboardItems: NavItem[] = [
  {
    group: 'Sales',
    label: 'Overview',
    href: '/dashboard',
    icon: <ChartSpline aria-hidden='true' />,
    primary: true,
  },
  {
    group: 'Sales',
    label: 'Orders',
    href: '/dashboard/orders',
    icon: <Package aria-hidden='true' />,
    primary: true,
    badge: (
      <Suspense>
        <OrdersToShip />
      </Suspense>
    ),
  },
  {
    group: 'Store',
    label: 'Settings',
    href: '/dashboard/settings',
    icon: <Settings aria-hidden='true' />,
    primary: true,
  },
  { group: 'Website', label: 'Home', href: '/', icon: <Home aria-hidden='true' /> },
  {
    group: 'Website',
    label: 'Showcase',
    href: '/showcase',
    icon: <GalleryVerticalEnd aria-hidden='true' />,
  },
  {
    group: 'Website',
    label: 'GitHub',
    href: 'https://github.com/craftsamo/turborepo-starter',
    icon: <Github aria-hidden='true' />,
    external: true,
  },
];
