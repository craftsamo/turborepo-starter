import type { Metadata } from 'next';
import { findOrders } from '@/server/orders';
import { getStore } from '@/server/store';
import { DashboardPage, PageHeading } from '../_components';
import { StoreForm } from './_components';

export const metadata: Metadata = {
  title: 'Settings',
};

export default async function SettingsPage() {
  const [store, orders] = await Promise.all([getStore(), findOrders({ limit: 20 })]);
  // One of several items shows more of what a receipt looks like.
  const sample = orders.find((order) => order.items.length > 2) ?? orders[0];

  return (
    <DashboardPage>
      <PageHeading eyebrow='Settings / Store' title='What customers read on their receipt.' />
      <StoreForm store={store} order={sample} />
    </DashboardPage>
  );
}
