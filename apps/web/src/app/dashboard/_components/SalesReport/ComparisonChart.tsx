'use client';

import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@workspace/ui/components/chart';
import { cn } from '@workspace/ui/lib/utils';
import { axisSteps } from '../../_utils';

const config = {
  current: { label: 'This time', color: 'var(--primary)' },
  previous: { label: 'Before', color: 'var(--muted-foreground)' },
} satisfies ChartConfig;

/** What the lines and the ground between them share. With reduced motion they are there at once. */
const drawing = { type: 'linear', animationDuration: 800 } as const;

export interface ComparedPoint {
  /** What the point is called on the axis, such as a day. */
  name: string;
  current: number;
  previous: number;
}

interface ComparisonChartProps {
  /** What is drawn, for screen readers. */
  label: string;
  points: ComparedPoint[];
  /** Writes an exact value. */
  format: (value: number) => string;
  /** Writes a value at the axis. */
  formatStep: (value: number) => string;
}

/**
 * Two lines over the same points, a dotted one for what was before, and the ground
 * between them tinted. A pointer, a finger or the arrow keys go through the points
 * and bring up the figures of each. It fills the box it is in.
 */
export const ComparisonChart = ({ label, points, format, formatStep }: ComparisonChartProps) => {
  const last = points.length - 1;
  const steps = axisSteps(
    Math.max(...points.flatMap(({ current, previous }) => [current, previous])),
  );
  // Between the first and the last there is room for one more name on a phone.
  const marks = [0, Math.floor(last / 2), last].map((index) => points[index]!.name);

  return (
    <ChartContainer config={config} className='aspect-auto size-full'>
      <ComposedChart data={points} margin={{ top: 8, right: 6 }} aria-label={label}>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey='name'
          ticks={marks}
          interval={0}
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          tick={({ x, y, payload, index }) => (
            <text x={x} y={y} dy='0.71em' textAnchor={(['start', 'middle', 'end'] as const)[index]}>
              {payload.value}
            </text>
          )}
        />
        <YAxis
          width='auto'
          ticks={steps}
          domain={[0, steps.at(-1) || 1]}
          tickFormatter={formatStep}
          tickLine={false}
          axisLine={false}
        />
        <ChartTooltip
          position={{ y: 0 }}
          content={({ active, payload, label: point }) => (
            // Reads out each point the arrow keys come to, like the tooltip of Recharts itself.
            <div role='status' aria-live='assertive'>
              <ChartTooltipContent
                active={active}
                payload={payload}
                label={point}
                formatter={(value, name) => (
                  <>
                    <span
                      aria-hidden='true'
                      className={cn(
                        'w-3 self-center border-t-2',
                        name === 'current'
                          ? 'border-(--color-current)'
                          : 'border-dotted border-(--color-previous)',
                      )}
                    />
                    <span className='text-muted-foreground'>
                      {config[name as keyof typeof config].label}
                    </span>
                    <span className='ml-auto font-medium tabular-nums'>
                      {format(Number(value))}
                    </span>
                  </>
                )}
              />
            </div>
          )}
        />
        <Area
          {...drawing}
          dataKey={({ current, previous }: ComparedPoint) => [previous, current]}
          tooltipType='none'
          activeDot={false}
          stroke='none'
          fill='var(--color-current)'
          fillOpacity={0.1}
        />
        <Line
          {...drawing}
          dataKey='previous'
          stroke='var(--color-previous)'
          strokeWidth={2}
          strokeDasharray='0 5'
          strokeLinecap='round'
          dot={false}
        />
        <Line
          {...drawing}
          dataKey='current'
          stroke='var(--color-current)'
          strokeWidth={2.5}
          strokeLinecap='round'
          dot={false}
          // Marks the end of the line. As a label it waits until the line has come there.
          label={({ index, x, y }) =>
            index === last ? <circle cx={x} cy={y} r={4.5} fill='var(--color-current)' /> : null
          }
        />
      </ComposedChart>
    </ChartContainer>
  );
};
