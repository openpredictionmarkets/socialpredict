import React, { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Segmented from '../ui/Segmented';
import { tokenColor, useTheme } from '../ui/ThemeProvider';
import { formatDateTime, formatProbability } from '../../utils/format';
import type { ChartPoint } from './ProbabilityChart';

export interface ProbabilitySample {
  timestamp: string | number | Date;
  probability: number;
}

interface DataPoint {
  x: Date;
  y: number;
}

// Only the fields read here from what recharts passes to a custom tooltip.
interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartPoint }>;
  sideLabel: string;
}

interface MarketChartProps {
  data?: ProbabilitySample[] | null;
  currentProbability?: number | null;
  title?: string;
  className?: string;
  closeDateTime?: string | null;
  yesLabel?: string;
  noLabel?: string;
  showHeader?: boolean;
  compact?: boolean;
  height?: number;
}

export const DAY = 24 * 60 * 60 * 1000;
export const RANGES: Array<{ value: string; label: string; ms?: number }> = [
  { value: '1d', label: '1D', ms: DAY },
  { value: '1w', label: '1W', ms: 7 * DAY },
  { value: '1m', label: '1M', ms: 30 * DAY },
  { value: 'all', label: 'All' },
];

// Closed markets stop at the close date; open markets extend to now with the current probability.
export const generateDataPoints = (
  data: ProbabilitySample[] | null | undefined,
  currentProbability: number | null | undefined,
  closeDateTime: string | null | undefined,
  isInverse = false,
  now = new Date(),
) => {
  let dataPoints: DataPoint[] = [];
  const closeDate = closeDateTime ? new Date(closeDateTime) : null;
  const isMarketClosed = closeDate && closeDate <= now;

  if (data && Array.isArray(data)) {
    const filteredData = isMarketClosed ? data.filter((item) => new Date(item.timestamp) <= closeDate!) : data;
    dataPoints = filteredData.map((item) => ({
      x: new Date(item.timestamp),
      y: isInverse ? 1 - item.probability : item.probability,
    }));
  }

  if (currentProbability !== undefined && currentProbability !== null && isMarketClosed && closeDate) {
    const lastPoint = dataPoints[dataPoints.length - 1];
    const lastY = lastPoint?.y ?? (isInverse ? 1 - currentProbability : currentProbability);
    if (!lastPoint || lastPoint.x.getTime() < closeDate.getTime()) {
      dataPoints.push({ x: closeDate, y: lastY });
    }
  }

  if (currentProbability !== undefined && currentProbability !== null && !isMarketClosed) {
    dataPoints.push({ x: now, y: isInverse ? 1 - currentProbability : currentProbability });
  }

  return dataPoints;
};

// Clips points to a trailing window, carrying the last earlier value to the window start so the step line is continuous.
export const clipToRange = (points: ChartPoint[], ms: number | undefined) => {
  if (!ms || points.length === 0) return points;
  const end = points[points.length - 1].t;
  const start = end - ms;
  if (points[0].t >= start) return points;
  const before = points.filter((p) => p.t < start);
  const inside = points.filter((p) => p.t >= start);
  return [{ t: start, p: before[before.length - 1].p }, ...inside];
};

export const tickFormatter = (span: number) => {
  const opts: Intl.DateTimeFormatOptions = span <= 2 * DAY ? { hour: '2-digit', minute: '2-digit' } : span <= 300 * DAY ? { day: 'numeric', month: 'short' } : { month: 'short', year: '2-digit' };
  const fmt = new Intl.DateTimeFormat('en-GB', opts);
  return (t: number) => fmt.format(new Date(t));
};

const ChartTooltip = ({ active, payload, sideLabel }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null;
  const { t, p } = payload[0].payload;
  return (
    <div className='rounded-sm border border-border-subtle bg-surface-2 px-2.5 py-1.5 text-caption shadow-overlay'>
      <p className='text-fg-muted'>{formatDateTime(new Date(t))}</p>
      <p className='font-semibold text-fg'>
        <span className='tabular'>{formatProbability(p)}</span> {sideLabel}
      </p>
    </div>
  );
};

const MarketChart = ({
  data,
  currentProbability,
  title = 'Chance over time',
  className = '',
  closeDateTime,
  yesLabel = 'Yes',
  noLabel = 'No',
  showHeader = true,
  compact = false,
  height,
}: MarketChartProps) => {
  const { theme } = useTheme();
  const [side, setSide] = useState('YES');
  const [range, setRange] = useState('all');
  const isNo = side === 'NO';
  const sideLabel = isNo ? noLabel : yesLabel;

  const colors = useMemo(() => {
    const line = tokenColor(isNo ? 'no' : 'yes');
    return {
      line,
      fill: tokenColor(isNo ? 'no' : 'yes', 0.12),
      grid: tokenColor('border-subtle'),
      ref: tokenColor('border-strong', 0.6),
      muted: tokenColor('fg-muted'),
      surface: tokenColor('surface-1'),
    };
    // theme is a dependency because tokenColor reads the active theme's variables.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, isNo]);

  const allPoints = useMemo(() => {
    const pts = generateDataPoints(data, currentProbability, closeDateTime, isNo).map((d) => ({ t: d.x.getTime(), p: d.y }));
    if (pts.length === 1) pts.unshift({ t: pts[0].t - DAY, p: pts[0].p });
    return pts;
  }, [data, currentProbability, closeDateTime, isNo]);

  const points = useMemo(() => clipToRange(allPoints, RANGES.find((r) => r.value === range)?.ms), [allPoints, range]);
  const span = points.length ? points[points.length - 1].t - points[0].t : 0;
  const first = points[0]?.p;
  const last = points[points.length - 1]?.p;
  const summary = points.length
    ? `${title}: chance of ${sideLabel} went from ${formatProbability(first)} on ${formatDateTime(new Date(points[0].t))} to ${formatProbability(last)} on ${formatDateTime(new Date(points[points.length - 1].t))}.`
    : `${title}: no trading history yet.`;
  const chartHeight = height || (compact ? 120 : 260);

  return (
    <figure className={`min-w-0 ${className}`}>
      <figcaption className='sr-only'>{summary}</figcaption>
      {showHeader && !compact && (
        <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
          <Segmented
            legend='Show chance of'
            size='sm'
            options={[
              { value: 'YES', label: yesLabel },
              { value: 'NO', label: noLabel },
            ]}
            value={side}
            onChange={setSide}
            className='max-w-[60%]'
          />
          <Segmented legend='Time range' size='sm' options={RANGES} value={range} onChange={setRange} />
        </div>
      )}
      <div aria-hidden='true' style={{ height: chartHeight }} className='-mx-1'>
        <ResponsiveContainer width='100%' height='100%'>
          <AreaChart accessibilityLayer={false} data={points} margin={{ top: 6, right: 0, bottom: 0, left: 4 }}>
            {!compact && <CartesianGrid vertical={false} stroke={colors.grid} />}
            <XAxis
              dataKey='t'
              type='number'
              scale='time'
              domain={['dataMin', 'dataMax']}
              tickFormatter={tickFormatter(span)}
              tick={{ fill: colors.muted, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={56}
              hide={compact}
            />
            <YAxis
              domain={[0, 1]}
              ticks={[0, 0.25, 0.5, 0.75, 1]}
              tickFormatter={(v) => `${Math.round(v * 100)}%`}
              orientation='right'
              width={44}
              tick={{ fill: colors.muted, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              hide={compact}
            />
            <ReferenceLine y={0.5} stroke={colors.ref} strokeDasharray='3 4' />
            {!compact && (
              <Tooltip content={<ChartTooltip sideLabel={sideLabel} />} cursor={{ stroke: colors.ref }} isAnimationActive={false} />
            )}
            <Area
              type='stepAfter'
              dataKey='p'
              stroke={colors.line}
              strokeWidth={2}
              fill={colors.fill}
              isAnimationActive={false}
              dot={false}
              activeDot={{ r: 4, fill: colors.line, stroke: colors.surface, strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
};

export default MarketChart;
