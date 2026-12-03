import React, { useEffect, useId, useMemo, useState } from 'react';
import { useTheme } from '../components/ui/ThemeProvider';
import { Area, AreaChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const PATHS = {
  coin: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M9.5 7.5h3.75a2.25 2.25 0 0 1 0 4.5H9.5z', 'M9.5 12h4.25a2.25 2.25 0 0 1 0 4.5H9.5z', 'M9.5 7.5v9', 'M11 6v1.5', 'M11 16.5V18'],
  trophy: ['M8 21h8', 'M12 17v4', 'M7 4h10v6a5 5 0 0 1-10 0z', 'M7 6H4v1a3 3 0 0 0 3 3', 'M17 6h3v1a3 3 0 0 1-3 3'],
  landmark: ['M3 21h18', 'M5 18h14', 'M6 18v-7', 'M10 18v-7', 'M14 18v-7', 'M18 18v-7', 'M12 3l9 5H3z'],
  cpu: ['M6 6h12v12H6z', 'M10 10h4v4h-4z', 'M9 3v3', 'M15 3v3', 'M9 18v3', 'M15 18v3', 'M3 9h3', 'M3 15h3', 'M18 9h3', 'M18 15h3'],
  film: ['M4 4h16v16H4z', 'M8 4v16', 'M16 4v16', 'M4 9h4', 'M4 15h4', 'M16 9h4', 'M16 15h4'],
  flask: ['M9 3h6', 'M10 3v6.5L4.6 18.4A1.75 1.75 0 0 0 6.1 21h11.8a1.75 1.75 0 0 0 1.5-2.6L14 9.5V3', 'M7.5 15h9'],
  trend: ['M3 17l6-6 4 4 8-8', 'M15 7h6v6'],
  gamepad: ['M7 7h10a5 5 0 0 1 0 10c-1.6 0-2.4-1.5-3.5-2h-3c-1.1.5-1.9 2-3.5 2A5 5 0 0 1 7 7z', 'M7 10v4', 'M5 12h4', 'M15.5 11h.01', 'M17.5 13h.01'],
  spark: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M6 6l2.5 2.5', 'M15.5 15.5L18 18', 'M18 6l-2.5 2.5', 'M8.5 15.5L6 18'],
  search: ['M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  bookmark: ['M6 4h12v17l-6-4-6 4z'],
  share: ['M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7', 'M12 3v12', 'M7 8l5-5 5 5'],
  flame: ['M12 21c-4 0-7-2.7-7-6.5 0-3.3 2.5-5.2 3.8-7.5.5 1.6 1.4 2.6 2.4 3C11 7 12.5 4.6 14 3c.4 2.7 5 5.3 5 11.5 0 3.8-3 6.5-7 6.5z'],
  clock: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  users: ['M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1', 'M16 3.5a4 4 0 0 1 0 7.5', 'M22 21v-1a6 6 0 0 0-4-5.6'],
  chevronRight: ['M9 6l6 6-6 6'],
  chevronLeft: ['M15 6l-6 6 6 6'],
  arrowUp: ['M12 19V5', 'M6 11l6-6 6 6'],
  arrowDown: ['M12 5v14', 'M6 13l6 6 6-6'],
  home: ['M4 11l8-7 8 7', 'M6 9.5V20h12V9.5'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  plus: ['M12 5v14', 'M5 12h14'],
  user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21v-1a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v1'],
  bars: ['M5 20V10', 'M12 20V4', 'M19 20v-7'],
  info: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
  sun: ['M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M12 2v2', 'M12 20v2', 'M4.9 4.9l1.4 1.4', 'M17.7 17.7l1.4 1.4', 'M2 12h2', 'M20 12h2', 'M4.9 19.1l1.4-1.4', 'M17.7 6.3l1.4-1.4'],
  moon: ['M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z'],
  bolt: ['M13 2L4 14h7l-1 8 9-12h-7z'],
  message: ['M4 5h16v11H8l-4 4z'],
};

export const Glyph = ({ name, size = 20, stroke = 1.75, className = '' }) => (
  <svg width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth={stroke} strokeLinecap='round' strokeLinejoin='round' aria-hidden='true' focusable='false' className={className}>
    {(PATHS[name] || PATHS.spark).map((d) => <path key={d} d={d} />)}
  </svg>
);

const TILE = {
  amber: 'bg-amber-400/15 text-amber-600 dark:text-amber-300',
  emerald: 'bg-emerald-400/15 text-emerald-700 dark:text-emerald-300',
  sky: 'bg-sky-400/15 text-sky-700 dark:text-sky-300',
  cyan: 'bg-cyan-400/15 text-cyan-700 dark:text-cyan-300',
  rose: 'bg-rose-400/15 text-rose-700 dark:text-rose-300',
  teal: 'bg-teal-400/15 text-teal-700 dark:text-teal-300',
  lime: 'bg-lime-400/20 text-lime-700 dark:text-lime-300',
  orange: 'bg-orange-400/15 text-orange-700 dark:text-orange-300',
  slate: 'bg-slate-400/15 text-slate-600 dark:text-slate-300',
};
export const TopicTile = ({ topic, size = 44, radius = 'rounded-xl' }) => (
  <span className={`inline-flex shrink-0 items-center justify-center ${radius} ${TILE[topic.hue] || TILE.slate}`} style={{ width: size, height: size }}>
    <Glyph name={topic.icon} size={Math.round(size * 0.5)} stroke={1.9} />
  </span>
);

export const SERIES = ['rgb(var(--series-1))', 'rgb(var(--series-2))', 'rgb(var(--series-3))', 'rgb(var(--series-4))'];

// Small area sparkline over a probability history.
export const Sparkline = ({ history, height = 48, color = 'rgb(var(--yes))', className = '' }) => {
  const id = useId();
  const d = useMemo(() => {
    if (!history || history.length < 2) return null;
    const t0 = history[0].t;
    const t1 = history[history.length - 1].t || t0 + 1;
    const W = 200;
    const pts = history.map((h) => [((h.t - t0) / (t1 - t0 || 1)) * W, (1 - h.p) * height]);
    let line = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) line += `H${pts[i][0]}V${pts[i][1]}`;
    return { line, area: `${line}V${height}H0Z` };
  }, [history, height]);
  if (!d) return <div style={{ height }} className={className} />;
  return (
    <svg viewBox={`0 0 200 ${height}`} preserveAspectRatio='none' className={`w-full ${className}`} style={{ height }} aria-hidden='true'>
      <defs>
        <linearGradient id={id} x1='0' x2='0' y1='0' y2='1'>
          <stop offset='0%' style={{ stopColor: color, stopOpacity: 0.28 }} />
          <stop offset='100%' style={{ stopColor: color, stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <path d={d.area} style={{ fill: `url(#${id})` }} />
      <path d={d.line} fill='none' style={{ stroke: color }} strokeWidth='1.75' vectorEffect='non-scaling-stroke' />
    </svg>
  );
};

const RANGES = [
  { id: '1D', ms: 86400000 },
  { id: '1W', ms: 7 * 86400000 },
  { id: '1M', ms: 30 * 86400000 },
  { id: 'All', ms: Infinity },
];

const ChartTip = ({ active, payload, label, series }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className='rounded-lg border border-border-subtle bg-surface-1 px-3 py-2 text-[13px] shadow-lg'>
      <p className='mb-1 text-fg-muted'>{new Date(label).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
      {payload.map((p, i) => (
        <p key={p.dataKey} className='flex items-center gap-2 font-semibold text-fg'>
          <span className='h-2 w-2 rounded-full' style={{ background: p.stroke }} />
          {series?.[i]?.label ? `${series[i].label} ` : ''}
          {Math.round(p.value * 100)}%
        </p>
      ))}
    </div>
  );
};

// Large probability chart. `series` is [{ label, history }]; one series renders as a filled area.
export const BigChart = ({ series = [], height = 320, accent = 'rgb(var(--yes))', rangeClass = '' }) => {
  const [range, setRange] = useState('All');
  const gid = useId().replace(/:/g, '');
  const data = useMemo(() => {
    const cutoff = Date.now() - RANGES.find((r) => r.id === range).ms;
    const times = [...new Set(series.flatMap((s) => s.history.map((h) => h.t)))].sort((a, b) => a - b);
    const inRange = times.filter((t) => t >= cutoff);
    const rows = (inRange.length ? inRange : times.slice(-1)).map((t) => {
      const row = { t };
      series.forEach((s, i) => {
        const last = [...s.history].reverse().find((h) => h.t <= t);
        row[`s${i}`] = last ? last.p : s.history[0]?.p;
      });
      return row;
    });
    if (rows.length) rows.push({ ...rows[rows.length - 1], t: Date.now() });
    if (rows.length && Number.isFinite(cutoff) && rows[0].t > cutoff) rows.unshift({ ...rows[0], t: cutoff });
    return rows;
  }, [series, range]);
  const single = series.length === 1;
  const axisTick = { fill: 'rgb(var(--fg-muted))', fontSize: 12 };
  const fmtX = (t) => new Date(t).toLocaleDateString('en', range === '1D' ? { hour: 'numeric' } : { month: 'short', day: 'numeric' });
  return (
    <div>
      <div style={{ height }}>
        <ResponsiveContainer>
          {single ? (
            <AreaChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id={gid} x1='0' x2='0' y1='0' y2='1'>
                  <stop offset='0%' stopColor={accent} stopOpacity={0.25} />
                  <stop offset='100%' stopColor={accent} stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey='t' type='number' scale='time' domain={['dataMin', 'dataMax']} tickFormatter={fmtX} tick={axisTick} axisLine={false} tickLine={false} minTickGap={48} />
              <YAxis orientation='right' domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(v) => `${v * 100}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={<ChartTip />} cursor={{ stroke: 'rgb(var(--border-strong))', strokeDasharray: '3 3' }} />
              <Area type='stepAfter' dataKey='s0' stroke={accent} strokeWidth={2.25} fill={`url(#${gid})`} isAnimationActive={false} />
            </AreaChart>
          ) : (
            <LineChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey='t' type='number' scale='time' domain={['dataMin', 'dataMax']} tickFormatter={fmtX} tick={axisTick} axisLine={false} tickLine={false} minTickGap={48} />
              <YAxis orientation='right' domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(v) => `${v * 100}%`} tick={axisTick} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={<ChartTip series={series} />} cursor={{ stroke: 'rgb(var(--border-strong))', strokeDasharray: '3 3' }} />
              {series.map((s, i) => <Line key={s.label} type='stepAfter' dataKey={`s${i}`} stroke={SERIES[i % 4]} strokeWidth={2.25} dot={false} isAnimationActive={false} />)}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
      <div className={`mt-3 flex gap-1 ${rangeClass}`} role='group' aria-label='Chart range'>
        {RANGES.map((r) => (
          <button key={r.id} type='button' onClick={() => setRange(r.id)} aria-pressed={range === r.id} className={`rounded-full px-3 py-1 text-[13px] font-semibold transition-colors ${range === r.id ? 'bg-fg text-canvas' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'}`}>
            {r.id}
          </button>
        ))}
      </div>
    </div>
  );
};

export const ThemeFlip = ({ className = '' }) => {
  const { theme, setPreference } = useTheme();
  const next = theme === 'light' ? 'dark' : 'light';
  return (
    <button type='button' onClick={() => setPreference(next)} aria-label={`Switch to ${next} theme`} className={className}>
      <Glyph name={theme === 'light' ? 'moon' : 'sun'} size={18} />
    </button>
  );
};

export const useMedia = (query) => {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatch(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return match;
};
