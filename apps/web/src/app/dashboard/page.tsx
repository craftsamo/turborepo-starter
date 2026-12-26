import type { Metadata } from 'next';
import type { PageProps } from '@workspace/types/web';
import { getSales } from '@/server/orders';
import { DashboardPage } from './_components';
import { SalesReport } from './_components/SalesReport';
import { parsePeriod } from './_utils';

export const metadata: Metadata = {
  title: 'Overview',
};

export default async function OverviewPage({ searchParams }: PageProps) {
  const { days } = await searchParams;
  const period = parsePeriod(days);
  const sales = await getSales(period);

  return (
    <DashboardPage>
      <SalesReport sales={sales} period={period} />
    </DashboardPage>
  );
}
