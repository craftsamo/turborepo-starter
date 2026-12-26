import { GalleryVerticalEnd, Github, Home, Radio } from 'lucide-react';
import { getTranslations } from 'next-intl/server';
import type { NavItem } from './types';

/**
 * Where the navigation leads, in this order. A phone has tabs for the ones
 * marked `primary` (four at most, the first four when none is) and a menu with
 * all of them, which it offers when some have no tab. The top bar has all of
 * them. The labels are in the language of the request.
 */
export const getNavItems = async (): Promise<NavItem[]> => {
  const t = await getTranslations('navigation');

  return [
    { label: t('home'), href: '/', icon: <Home aria-hidden='true' />, primary: true },
    {
      label: t('showcase'),
      href: '/showcase',
      icon: <GalleryVerticalEnd aria-hidden='true' />,
      primary: true,
    },
    { label: t('streaming'), href: '/showcase/streaming', icon: <Radio aria-hidden='true' /> },
    {
      label: t('github'),
      href: 'https://github.com/craftsamo/turborepo-starter',
      icon: <Github aria-hidden='true' />,
      primary: true,
      external: true,
    },
  ];
};
