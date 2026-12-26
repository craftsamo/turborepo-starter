import { GalleryVerticalEnd, Github, Home, Radio } from 'lucide-react';
import type { NavItem } from './types';

/**
 * Where the navigation leads, in this order. A phone has tabs for the ones
 * marked `primary` (four at most, the first four when none is) and a menu with
 * all of them, which it offers when some have no tab. The top bar has all of
 * them.
 */
export const navItems: NavItem[] = [
  { label: 'Home', href: '/', icon: <Home aria-hidden='true' />, primary: true },
  {
    label: 'Showcase',
    href: '/showcase',
    icon: <GalleryVerticalEnd aria-hidden='true' />,
    primary: true,
  },
  { label: 'Streaming', href: '/showcase/streaming', icon: <Radio aria-hidden='true' /> },
  {
    label: 'GitHub',
    href: 'https://github.com/craftsamo/turborepo-starter',
    icon: <Github aria-hidden='true' />,
    primary: true,
    external: true,
  },
];
