import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import type { LayoutProps } from '@workspace/types/web';
import { isSidebarOpen, SIDEBAR_COOKIE } from '@/components/Navigation';
import { SidebarShell } from '@/components/Navigation/SidebarShell';
import { requireUser } from '@/server/session';
import { Account, UserAvatar } from './_components';
import { dashboardItems } from './items';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

/**
 * Layout of the dashboard, which has its own chrome instead of that of the `(app)` group.
 * Where the navigation leads is in `items.tsx`.
 * @param {LayoutProps} props - The layout properties.
 */
export default async function DashboardLayout(props: LayoutProps) {
  const [cookieStore, user] = await Promise.all([cookies(), requireUser()]);

  return (
    <SidebarShell
      items={dashboardItems}
      variant='floating'
      surface='glass'
      account={<Account {...user} />}
      avatar={<UserAvatar name={user.name} />}
      defaultOpen={isSidebarOpen(cookieStore.get(SIDEBAR_COOKIE)?.value)}
    >
      {props.children}
    </SidebarShell>
  );
}
