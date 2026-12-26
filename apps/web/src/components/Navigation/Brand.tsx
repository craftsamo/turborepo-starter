import type { ComponentProps } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@workspace/ui/lib/utils';
import Logo from '../../../public/image/logo.svg';

/** The name of the app, which leads home. */
export const Brand = ({
  onNavigate,
  className,
}: Pick<ComponentProps<typeof Link>, 'onNavigate' | 'className'>) => (
  <Link
    href='/'
    onNavigate={onNavigate}
    className={cn(
      'relative flex h-10 shrink-0 items-center gap-2 rounded-full px-2 transition-colors hover:bg-foreground/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:pr-3 sm:pl-3',
      className,
    )}
  >
    <Image className='size-5' src={Logo} alt='turborepo-starter-logo' />
    <p className='truncate text-base font-bold sm:text-sm'>Turborepo Starter</p>
  </Link>
);
