import { GalleryVerticalEnd, Github, Home } from 'lucide-react';
import type { NavItem } from './types';

/** Where the navigation of the `(app)` group leads, on every viewport. */
export const navItems: NavItem[] = [
  { label: 'Home', href: '/', icon: <Home aria-hidden='true' /> },
  { label: 'Showcase', href: '/showcase', icon: <GalleryVerticalEnd aria-hidden='true' /> },
  {
    label: 'GitHub',
    href: 'https://github.com/craftsamo/turborepo-starter',
    icon: <Github aria-hidden='true' />,
    external: true,
  },
];
