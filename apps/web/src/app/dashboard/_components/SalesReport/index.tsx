'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { Tabs, TabsContent, TabsList } from '@workspace/ui/components/tabs';
import { HStack } from '@/components';
import type { Sales } from '@/types/order';
import {
  DEFAULT_PERIOD,
  describeChange,
  formatShortDay,
  METRICS,
  percentChange,
  PERIODS,
  runUp,
  type Metric,
  type Period,
} from '../../_utils';
import { PageHeading } from '../PageHeading';
import { ParamSwitch } from '../ParamSwitch';
import { MetricTab } from './MetricTab';

/**
 * What draws the chart is a third of the code of the page, so it comes after the rest.
 * The `loading` lets the rest work until then; without one, all of it would wait.
 */
const ComparisonChart = dynamic(
  () => import('./ComparisonChart').then((module) => module.ComparisonChart),
  { loading: () => null },
);

const metrics = Object.keys(METRICS) as Metric[];
const periodOptions = PERIODS.map((days) => ({ value: String(days), label: `${days} days` }));

/**
 * How a period went against the one before it. The heading, the figure and the chart
 * all speak of one metric, and the tabs below choose which.
 */
export const SalesReport = ({ sales, period }: { sales: Sales; period: Period }) => {
  const [metric, setMetric] = useState<Metric>('revenue');

  const { label, subject, format, formatStep } = METRICS[metric];
  const line = runUp(sales.current, metric);
  const lineBefore = runUp(sales.previous, metric);
  const [total, totalBefore] = [line.at(-1)!, lineBefore.at(-1)!];
  const points = sales.current.map(({ day }, index) => ({
    name: formatShortDay(day),
    current: line[index]!,
    previous: lineBefore[index]!,
  }));

  return (
    <>
      <HStack asChild collapse align='stretch' className='sm:items-end sm:justify-between'>
        <header>
          <PageHeading
            eyebrow={`Overview / Last ${period} days`}
            title={describeChange(subject, percentChange(total, totalBefore), period)}
          />
          <ParamSwitch
            label='Period'
            name='days'
            options={periodOptions}
            value={String(period)}
            fallback={String(DEFAULT_PERIOD)}
          />
        </header>
      </HStack>

      <Tabs value={metric} onValueChange={(value) => setMetric(value as Metric)} className='gap-6'>
        {/* No stop on the way of the Tab key, since the chart in it is one. */}
        <TabsContent value={metric} tabIndex={-1}>
          <p className='text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl'>
            {format(total)}
          </p>
          {/* The dots under the second figure are those of its line in the chart. */}
          <p className='mt-2 mb-6 text-sm text-muted-foreground'>
            against{' '}
            <span className='border-b-2 border-dotted border-muted-foreground font-medium text-foreground tabular-nums'>
              {format(totalBefore)}
            </span>{' '}
            in the {period} days before
          </p>
          <div className='h-60 sm:h-80'>
            <ComparisonChart
              label={`${label} so far, day by day`}
              points={points}
              format={format}
              formatStep={formatStep}
            />
          </div>
        </TabsContent>

        <TabsList
          variant='line'
          aria-label='Metric'
          // The lines between the tabs are the ground of the list.
          className='grid w-full grid-cols-1 items-stretch gap-px border-y bg-border p-0 group-data-[orientation=horizontal]/tabs:h-auto sm:grid-cols-3'
        >
          {metrics.map((key) => (
            <MetricTab key={key} metric={key} sales={sales} />
          ))}
        </TabsList>
      </Tabs>
    </>
  );
};
