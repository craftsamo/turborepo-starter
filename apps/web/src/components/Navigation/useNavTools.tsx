'use client';

import { Languages, LoaderCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useLocaleSwitch } from '@/i18n/use-locale-switch';
import { ThemeIcons, ThemeText, useThemeToggle } from '../Theme';
import type { NavTool } from './types';

/**
 * The buttons beside the destinations: the language switch and the theme toggle.
 * A project adds its own here and every screen has it. A single one is there
 * itself; from two on they are stowed behind one button.
 *
 * The language switch names the other language in its own script ("日本語" on
 * English pages, "English" on Japanese pages), so a reader who cannot read the
 * current language still finds it.
 */
export const useNavTools = (): NavTool[] => {
  const t = useTranslations('navigation');
  const tLanguage = useTranslations('language');
  const { locale, options, isPending, switchLocale } = useLocaleSwitch();
  const { theme, toggle } = useThemeToggle();
  const nextLocale = options.find((option) => option.code !== locale) ?? options[0];

  return [
    {
      id: 'language',
      label: tLanguage('switchTo', { language: nextLocale.label }),
      icon: isPending ? (
        <LoaderCircle aria-hidden='true' className='animate-spin motion-reduce:animate-none' />
      ) : (
        <Languages aria-hidden='true' />
      ),
      text: <span lang={nextLocale.code}>{nextLocale.label}</span>,
      busy: isPending,
      onPress: () => switchLocale(nextLocale.code),
    },
    {
      id: 'theme',
      label: t(`toggleTheme.${theme ?? 'unknown'}`),
      icon: <ThemeIcons />,
      text: <ThemeText light={t('theme.light')} dark={t('theme.dark')} />,
      onPress: toggle,
    },
  ];
};
