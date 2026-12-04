import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/httpClient';
import { formatProbability } from '../../utils/format';
import {
  answerLabel,
  answerLinePath,
  buildStepPath,
  chartSamplesFromAnswer,
  chartSamplesFromDetails,
  currentProbabilityFromAnswer,
  currentProbabilityFromDetails,
  sampleToPoint,
  toNumber,
} from '../../pages/markets/discovery';
import type { DiscoveryPin, MarketDetails, MarketDiscoveryReadModel, MarketGroupDetails, PinnedMarket } from '../../api/types';

const W = 480;
const H = 120;
const INSET = 6;
const SERIES = ['--series-1', '--series-2', '--series-3', '--series-4'];

const Gridlines = () => (
  <>
    {[0.25, 0.75].map((t) => (
      <line key={t} x1='0' x2={W} y1={INSET + (1 - t) * (H - 2 * INSET)} y2={INSET + (1 - t) * (H - 2 * INSET)} className='stroke-border-subtle' strokeWidth='1' vectorEffect='non-scaling-stroke' />
    ))}
    <line x1='0' x2={W} y1={H / 2} y2={H / 2} className='stroke-border-strong' strokeWidth='1' strokeDasharray='3 4' vectorEffect='non-scaling-stroke' opacity='0.6' />
  </>
);

const SingleSparkline = ({ details }: { details: MarketDetails }) => {
  const samples = chartSamplesFromDetails(details);
  const minTime = Math.min(...samples.map((s) => s.timestamp));
  const maxTime = Math.max(Math.max(...samples.map((s) => s.timestamp)), Date.now(), minTime + 1);
  const points = samples.map((s) => sampleToPoint(s, minTime, maxTime, W, H, INSET));
  const path = `${buildStepPath(points)} H ${W - INSET}`;
  const area = `${path} L ${W - INSET} ${H - INSET} L ${INSET} ${H - INSET} Z`;
  const p = currentProbabilityFromDetails(details);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio='none' className='h-full w-full' role='img' aria-label={`Chance of Yes over time, now ${formatProbability(p)}`}>
      <Gridlines />
      <path d={area} style={{ fill: 'rgb(var(--yes) / 0.08)' }} />
      <path d={path} fill='none' style={{ stroke: 'rgb(var(--yes))' }} strokeWidth='2' vectorEffect='non-scaling-stroke' strokeLinejoin='round' />
    </svg>
  );
};

const GroupSparkline = ({ groupDetails }: { groupDetails?: MarketGroupDetails }) => {
  const answers = (groupDetails?.answers || []).slice(0, SERIES.length);
  const all = answers.flatMap(chartSamplesFromAnswer);
  const now = Date.now();
  const minTime = all.length ? Math.min(...all.map((s) => s.timestamp), now) : now;
  const maxTime = Math.max(all.length ? Math.max(...all.map((s) => s.timestamp)) : now, now, minTime + 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio='none' className='h-full w-full' role='img' aria-label='Answer probabilities over time'>
      <Gridlines />
      {answers.map((answer, i) => (
        <path
          key={answer.marketId || answer.id || i}
          d={answerLinePath(answer, minTime, maxTime, W, H, INSET)}
          fill='none'
          stroke={`rgb(var(${SERIES[i]}))`}
          strokeWidth='2'
          vectorEffect='non-scaling-stroke'
        />
      ))}
    </svg>
  );
};

const PinCard = ({ pin, details, groupDetails }: PinnedMarket) => {
  const market: Partial<MarketDetails['market']> = details.market || {};
  const marketId = market.id || pin.marketId;
  const group = market.marketGroup || null;
  const answers = group?.id ? (groupDetails?.answers || []).slice(0, SERIES.length) : [];
  const title = group?.questionTitle || market.questionTitle || pin.label || `Market #${marketId}`;
  const p = currentProbabilityFromDetails(details);

  return (
    <Link
      to={marketId ? `/markets/${marketId}` : '#'}
      className='panel group flex flex-col p-4 transition-colors duration-fast hover:border-border-strong'
    >
      <div className='flex items-start justify-between gap-4'>
        <h3 className='line-clamp-2 text-title-sm font-semibold text-fg'>{title}</h3>
        {!group?.id && (
          <div className='shrink-0 text-right'>
            <span className='block text-num-lg font-bold tabular text-fg'>{formatProbability(p)}</span>
            <span className='text-micro text-fg-muted'>chance</span>
          </div>
        )}
      </div>
      <div className='mt-3 h-24'>
        {group?.id && answers.length ? <GroupSparkline groupDetails={groupDetails} /> : <SingleSparkline details={details} />}
      </div>
      {answers.length > 0 && (
        <ul className='mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-caption'>
          {answers.map((answer, i) => (
            <li key={answer.marketId || answer.id || i} className='flex min-w-0 items-center gap-2'>
              <span className='h-0.5 w-3 shrink-0 rounded-full' style={{ background: `rgb(var(${SERIES[i]}))` }} aria-hidden='true' />
              <span className='truncate text-fg-secondary'>{answerLabel(answer, i)}</span>
              <span className='ml-auto tabular font-semibold text-fg'>{Math.round(currentProbabilityFromAnswer(answer) * 100)}%</span>
            </li>
          ))}
        </ul>
      )}
      {group?.id && (
        <p className='mt-2 text-micro text-fg-muted'>
          Grouped market{toNumber(group.answerCount, 0) > 0 ? ` · ${toNumber(group.answerCount, 0)} answers` : ''}
        </p>
      )}
    </Link>
  );
};

// The pinned read model ships an empty probability history, which would show the
// initial probability instead of the current one, so fill it from market details.
const withProbabilityHistory = async ({ pin, details, groupDetails }: PinnedMarket): Promise<PinnedMarket> => {
  const id = details.market?.id;
  if (groupDetails || !id || details.probabilityChanges?.length) return { pin, details, groupDetails };
  try {
    const full = await apiRequest<MarketDetails>(`/v0/markets/${id}`, { fallbackMessage: 'Failed to load market' });
    return { pin, details: { ...details, probabilityChanges: full?.probabilityChanges || [] }, groupDetails };
  } catch {
    return { pin, details, groupDetails };
  }
};

const FeaturedMarketPins = ({ marketPins = [], discoverySlug = 'markets' }: { marketPins?: DiscoveryPin[]; discoverySlug?: string }) => {
  const [pinned, setPinned] = useState<PinnedMarket[]>([]);
  const pinKey = marketPins.map((p) => `${p.id || ''}:${p.marketId || ''}:${p.sortOrder || ''}`).join('|');

  useEffect(() => {
    let ignore = false;
    if (!marketPins.some((p) => Number(p.marketId) > 0)) {
      setPinned([]);
      return () => {
        ignore = true;
      };
    }
    apiRequest<MarketDiscoveryReadModel>(`/v0/read/market-discovery/${encodeURIComponent(discoverySlug || 'markets')}?limit=1&offset=0`, {
      fallbackMessage: 'Failed to load pinned market read model',
    })
      .then((data) => {
        const items = Array.isArray(data.pinnedMarkets) ? data.pinnedMarkets : [];
        return Promise.all(items.filter((i) => i?.details?.market).map(withProbabilityHistory));
      })
      .then((items) => !ignore && setPinned(items))
      .catch(() => !ignore && setPinned([]));
    return () => {
      ignore = true;
    };
    // pinKey captures the pin list identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discoverySlug, pinKey]);

  if (!pinned.length) return null;

  return (
    <section aria-labelledby='featured-heading'>
      <h2 id='featured-heading' className='mb-3 text-body-sm font-semibold text-fg-secondary'>
        Featured
      </h2>
      <div className='grid gap-3 md:grid-cols-2'>
        {pinned.map(({ pin, details, groupDetails }) => (
          <PinCard key={`pin-${pin.id || details.market?.id || pin.sortOrder}`} pin={pin} details={details} groupDetails={groupDetails} />
        ))}
      </div>
    </section>
  );
};

export default FeaturedMarketPins;
