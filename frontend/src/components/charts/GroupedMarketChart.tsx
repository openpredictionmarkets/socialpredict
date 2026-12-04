import React, { useMemo, useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Segmented from '../ui/Segmented';
import { tokenColor, useTheme } from '../ui/ThemeProvider';
import { RANGES, tickFormatter } from './MarketChart';
import { formatDateTime, formatProbability } from '../../utils/format';
import type { ChartPoint } from './ProbabilityChart';
import type { ProbabilityChange } from '../../api/types';

// The answer fields the chart reads: group answers, optionally merged with their read-model summary.
export interface ChartAnswer {
  answerLabel?: string;
  displayOrder?: number;
  probabilityChanges?: ProbabilityChange[] | null;
  summary?: { lastProbability?: number; probabilityChanges?: ProbabilityChange[] | null } | null;
  market?: {
    lastProbability?: number;
    market?: { marketGroup?: { answerLabel?: string }; initialProbability?: number; resolutionDateTime?: string } | null;
  } | null;
}

interface Series {
  key: string;
  label: string;
  current: number;
  points: ChartPoint[];
}

// One merged row: the time plus each series' value by key.
type Row = { t: number; [key: string]: number | null };

// More than four categorical hues stop being distinguishable, so the chart shows the four leading answers.
export const MAX_SERIES = 4;
export const SERIES_CLASS = ['bg-series-1', 'bg-series-2', 'bg-series-3', 'bg-series-4'];

const toNumber = (value: unknown, fallback = 0.5) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toDate = (value: string | number | null | undefined) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

export const answerLabel = (answer: ChartAnswer | null | undefined, index: number) => answer?.answerLabel || answer?.market?.market?.marketGroup?.answerLabel || `Answer ${index + 1}`;

export const answerProbability = (answer: ChartAnswer | null | undefined) =>
  toNumber(
    answer?.probabilityChanges?.[answer.probabilityChanges!.length - 1]?.probability ??
      answer?.summary?.lastProbability ??
      answer?.market?.lastProbability ??
      answer?.market?.market?.initialProbability,
    0.5
  );

const answerPoints = (answer: ChartAnswer) => {
  const changes = Array.isArray(answer?.probabilityChanges)
    ? answer.probabilityChanges
    : Array.isArray(answer?.summary?.probabilityChanges)
      ? answer.summary.probabilityChanges
      : [];
  const now = new Date();
  const closeDate = toDate(answer?.market?.market?.resolutionDateTime);
  const isClosed = closeDate && closeDate <= now;
  // An unparseable timestamp compares as false, so that point is dropped.
  const filtered = isClosed ? changes.filter((point) => toDate(point.timestamp)?.getTime()! <= closeDate.getTime()) : changes;
  const points = filtered
    .map((point) => ({ t: toDate(point.timestamp)?.getTime(), p: toNumber(point.probability, answerProbability(answer)) }))
    // Points without a parseable time are dropped here.
    .filter((point) => point.t) as ChartPoint[];
  const finalT = (isClosed ? closeDate : now).getTime();
  const finalP = points[points.length - 1]?.p ?? answerProbability(answer);
  if (!points.length || points[points.length - 1].t < finalT) points.push({ t: finalT, p: finalP });
  return points;
};

// One row per timestamp across all answers, each answer carried forward from its last change.
const mergeSeries = (series: Series[]) => {
  const times = [...new Set(series.flatMap((s) => s.points.map((p) => p.t)))].sort((a, b) => a - b);
  const cursors = series.map(() => 0);
  const last = series.map((s) => s.points[0]?.p ?? null);
  return times.map((t) => {
    const row: Row = { t };
    series.forEach((s, i) => {
      while (cursors[i] < s.points.length && s.points[cursors[i]].t <= t) {
        last[i] = s.points[cursors[i]].p;
        cursors[i] += 1;
      }
      row[s.key] = s.points[0] && s.points[0].t <= t ? last[i] : null;
    });
    return row;
  });
};

const clipRows = (rows: Row[], ms: number | undefined, keys: string[]) => {
  if (!ms || rows.length === 0) return rows;
  const start = rows[rows.length - 1].t - ms;
  if (rows[0].t >= start) return rows;
  const before = rows.filter((r) => r.t < start);
  const carried: Row = { t: start };
  keys.forEach((k) => {
    carried[k] = before[before.length - 1][k];
  });
  return [carried, ...rows.filter((r) => r.t >= start)];
};

const GroupTooltip = ({ active, payload, series }: { active?: boolean; payload?: Array<{ payload: Row }>; series: Series[] }) => {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className='rounded-sm border border-border-subtle bg-surface-2 px-2.5 py-1.5 text-caption shadow-overlay'>
      <p className='mb-1 text-fg-muted'>{formatDateTime(new Date(row.t))}</p>
      {series.map((s, i) =>
        row[s.key] == null ? null : (
          <p key={s.key} className='flex items-center gap-2 text-fg'>
            <span aria-hidden='true' className={`h-2 w-2 shrink-0 rounded-full ${SERIES_CLASS[i]}`} />
            <span className='max-w-[10rem] truncate'>{s.label}</span>
            <span className='ml-auto pl-3 font-semibold tabular'>{formatProbability(row[s.key])}</span>
          </p>
        )
      )}
    </div>
  );
};

export default function GroupedMarketChart({ answers = [], title = 'Chance over time' }: { answers?: ChartAnswer[]; title?: string }) {
  const { theme } = useTheme();
  const [range, setRange] = useState('all');

  const series = useMemo(
    () =>
      [...answers]
        .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0))
        .map((answer, index) => ({ key: `a${index}`, label: answerLabel(answer, index), current: answerProbability(answer), points: answerPoints(answer) }))
        .sort((a, b) => b.current - a.current)
        .slice(0, MAX_SERIES),
    [answers]
  );
  const keys = series.map((s) => s.key);
  const allRows = useMemo(() => mergeSeries(series), [series]);
  const rows = useMemo(() => clipRows(allRows, RANGES.find((r) => r.value === range)?.ms, keys), [allRows, range]); // eslint-disable-line react-hooks/exhaustive-deps
  const span = rows.length ? rows[rows.length - 1].t - rows[0].t : 0;
  const colors = useMemo(
    () => ({
      series: series.map((_, i) => tokenColor(`series-${i + 1}`)),
      grid: tokenColor('border-subtle'),
      muted: tokenColor('fg-muted'),
      surface: tokenColor('surface-1'),
      ref: tokenColor('border-strong', 0.6),
    }),
    [theme, series] // eslint-disable-line react-hooks/exhaustive-deps
  );
  const hidden = answers.length - series.length;
  const summary = `${title}. ${series.map((s) => `${s.label} ${formatProbability(s.current)}`).join(', ')}.${hidden > 0 ? ` ${hidden} more answers not charted.` : ''}`;

  return (
    <figure className='min-w-0'>
      <figcaption className='sr-only'>{summary}</figcaption>
      <div className='mb-3 flex flex-wrap items-start justify-between gap-x-4 gap-y-2'>
        <ul className='flex min-w-0 flex-wrap gap-x-4 gap-y-1 text-caption text-fg-secondary' aria-hidden='true'>
          {series.map((s, i) => (
            <li key={s.key} className='flex min-w-0 items-center gap-1.5'>
              <span className={`h-2 w-2 shrink-0 rounded-full ${SERIES_CLASS[i]}`} />
              <span className='max-w-[9rem] truncate'>{s.label}</span>
              <span className='font-semibold text-fg tabular'>{formatProbability(s.current)}</span>
            </li>
          ))}
        </ul>
        <Segmented legend='Time range' size='sm' options={RANGES} value={range} onChange={setRange} />
      </div>
      <div aria-hidden='true' style={{ height: 260 }} className='-mx-1'>
        <ResponsiveContainer width='100%' height='100%'>
          <LineChart accessibilityLayer={false} data={rows} margin={{ top: 6, right: 0, bottom: 0, left: 4 }}>
            <CartesianGrid vertical={false} stroke={colors.grid} />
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
            />
            <Tooltip content={<GroupTooltip series={series} />} cursor={{ stroke: colors.ref }} isAnimationActive={false} />
            {series.map((s, i) => (
              <Line
                key={s.key}
                type='stepAfter'
                dataKey={s.key}
                stroke={colors.series[i]}
                strokeWidth={2}
                dot={false}
                connectNulls
                isAnimationActive={false}
                activeDot={{ r: 4, fill: colors.series[i], stroke: colors.surface, strokeWidth: 2 }}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      {hidden > 0 && <p className='mt-2 text-caption text-fg-muted'>Showing the {MAX_SERIES} leading answers. All answers are listed below.</p>}
    </figure>
  );
}
