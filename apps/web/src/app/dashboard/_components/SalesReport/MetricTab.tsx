import { TabsTrigger } from '@workspace/ui/components/tabs';
import type { Sales, SalesDay } from '@/types/order';
import { formatChange, METRICS, percentChange, runUp, type Metric } from '../../_utils';

/** A metric with what it came to, as the tab that shows it in the chart. */
export const MetricTab = ({ metric, sales }: { metric: Metric; sales: Sales }) => {
  const { label, format } = METRICS[metric];
  const totalOf = (days: SalesDay[]) => runUp(days, metric).at(-1)!;
  const total = totalOf(sales.current);
  const change = percentChange(total, totalOf(sales.previous));

  return (
    <TabsTrigger
      value={metric}
      // The mark of the chosen one is a bar beside its row on a phone, else along its top edge.
      className='h-auto items-baseline justify-start gap-4 rounded-none border-0 bg-background! px-0 py-3.5 font-normal before:absolute before:inset-y-3 before:-left-3 before:w-0.5 before:rounded-full before:bg-primary before:opacity-0 before:transition-opacity after:hidden data-[state=active]:before:opacity-100 sm:flex-col sm:items-start sm:gap-1 sm:px-5 sm:before:inset-x-0 sm:before:top-[-1.5px] sm:before:bottom-auto sm:before:h-0.5 sm:before:w-auto sm:first:pl-0'
    >
      <span className='flex-1 text-left'>{label}</span>
      <span className='flex items-baseline gap-3'>
        <span className='font-medium tabular-nums sm:text-xl'>{format(total)}</span>
        <span className='w-11 text-right text-muted-foreground tabular-nums sm:w-auto'>
          {change !== null && formatChange(change)}
        </span>
      </span>
    </TabsTrigger>
  );
};
