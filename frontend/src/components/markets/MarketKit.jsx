import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import Icon from '../ui/Icon';
import { API_URL } from '../../config';
import { normalizeProbabilityChanges } from '../../pages/markets/discovery';
import { TOPIC_TILE_CLASS } from './topics';

export const pct = (p) => `${Math.round((Number(p) || 0) * 100)}%`;

// User-entered outcome labels sometimes carry pictographs ("BULL 🚀"); buttons show the words only.
export const outcomeText = (raw, fallback) => {
  const clean = String(raw || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  return clean && clean.toUpperCase() !== fallback.toUpperCase() ? clean : fallback;
};
export const yesText = (market) => outcomeText(market?.yesLabel, 'Yes');
export const noText = (market) => outcomeText(market?.noLabel, 'No');

export const TopicTile = ({ topic, size = 40, className = '' }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center ${size >= 56 ? 'rounded-2xl' : size >= 40 ? 'rounded-md' : 'rounded-sm'} ${TOPIC_TILE_CLASS[topic.hue] || TOPIC_TILE_CLASS.slate} ${className}`}
    style={{ width: size, height: size }}
    aria-hidden='true'
  >
    <Icon name={topic.icon} size={Math.round(size * 0.5)} strokeWidth={1.9} />
  </span>
);

// Semicircle gauge; the number sits on the arc's baseline and the label below it.
export const ChanceGauge = ({ p, label = 'chance' }) => {
  const len = Math.PI * 26;
  const tone = p >= 0.5 ? 'rgb(var(--yes))' : 'rgb(var(--no))';
  return (
    <div className='relative h-[52px] w-16 shrink-0' role='img' aria-label={`${pct(p)} ${label}`}>
      <svg viewBox='0 0 64 34' className='absolute inset-x-0 top-0 h-[34px] w-16' aria-hidden='true'>
        <path d='M6 31a26 26 0 0 1 52 0' fill='none' style={{ stroke: 'rgb(var(--surface-3))' }} strokeWidth='4.5' strokeLinecap='round' />
        <path d='M6 31a26 26 0 0 1 52 0' fill='none' style={{ stroke: tone }} strokeWidth='4.5' strokeLinecap='round' strokeDasharray={`${len * p} ${len}`} />
      </svg>
      <span className='absolute inset-x-0 top-[19px] text-center text-[15px] font-bold leading-none tabular-nums text-fg' aria-hidden='true'>{pct(p)}</span>
      <span className='absolute inset-x-0 top-[39px] text-center text-[11px] font-medium leading-none text-fg-muted' aria-hidden='true'>{label}</span>
    </div>
  );
};

export const PointChange = ({ value, suffix = '', className = '' }) => {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  if (value === 0) return <span className={`text-[13px] font-semibold tabular-nums text-fg-muted ${className}`}>0{suffix}</span>;
  const up = value > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[13px] font-semibold tabular-nums ${up ? 'text-yes' : 'text-no'} ${className}`}>
      <Icon name={up ? 'arrowUp' : 'arrowDown'} size={13} strokeWidth={2.5} />
      <span className='sr-only'>{up ? 'up' : 'down'}</span>
      {Math.abs(value)}
      {suffix}
    </span>
  );
};

export const Sparkline = ({ history, height = 40, color = 'rgb(var(--yes))', className = '' }) => {
  const id = useId().replace(/:/g, '');
  const d = useMemo(() => {
    if (!history || history.length < 2) return null;
    const t0 = history[0].t;
    const span = history[history.length - 1].t - t0 || 1;
    const pts = history.map((h) => [((h.t - t0) / span) * 200, (1 - h.p) * height]);
    let line = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length; i += 1) line += `H${pts[i][0]}V${pts[i][1]}`;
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

// --- Probability history -----------------------------------------------------------------
// The market list carries no history, so each sparkline needs the market's detail request.
// Requests are cached per market and only made once a card is on screen.
const historyCache = new Map();

export const historyFromDetails = (details) => {
  const changes = normalizeProbabilityChanges(details?.probabilityChanges ?? details?.ProbabilityChanges)
    .map((c) => ({ t: new Date(c.timestamp).getTime(), p: Number(c.probability) }))
    .filter((c) => Number.isFinite(c.t) && Number.isFinite(c.p));
  const created = new Date(details?.market?.createdAt || Date.now()).getTime();
  const initial = Number(details?.market?.initialProbability ?? 0.5);
  const series = [{ t: created, p: initial }, ...changes];
  return series.length > 1 ? [...series, { t: Date.now(), p: series[series.length - 1].p }] : series;
};

export const fetchHistory = (marketId) => {
  if (!historyCache.has(marketId)) {
    historyCache.set(
      marketId,
      fetch(`${API_URL}/v0/markets/${marketId}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('history'))))
        .then((body) => historyFromDetails(body?.result ?? body))
        .catch(() => {
          historyCache.delete(marketId);
          return null;
        }),
    );
  }
  return historyCache.get(marketId);
};

export const useInView = (rootMargin = '200px') => {
  const ref = useRef(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return undefined;
    if (!('IntersectionObserver' in window)) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver((entries) => entries[0]?.isIntersecting && setSeen(true), { rootMargin });
    io.observe(node);
    return () => io.disconnect();
  }, [rootMargin, seen]);
  return [ref, seen];
};

export const useHistories = (ids, enabled = true) => {
  const key = (ids || []).join(',');
  const [map, setMap] = useState({});
  useEffect(() => {
    if (!enabled || !key) return undefined;
    let live = true;
    key.split(',').forEach((id) => {
      fetchHistory(id).then((h) => live && h && setMap((m) => (m[id] ? m : { ...m, [id]: h })));
    });
    return () => {
      live = false;
    };
  }, [key, enabled]);
  return map;
};

// Points moved over the window (default 7 days), from a {t,p} history.
export const changeOver = (history, ms = 7 * 86400000) => {
  if (!history || history.length < 2) return null;
  const now = history[history.length - 1];
  const cutoff = now.t - ms;
  const past = [...history].reverse().find((h) => h.t <= cutoff) || history[0];
  return Math.round((now.p - past.p) * 100);
};
