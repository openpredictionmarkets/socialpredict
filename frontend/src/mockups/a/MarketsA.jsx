import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import NavA, { BottomTabsA, TopicTabs } from './NavA';
import { BigChart, Glyph, SERIES, Sparkline, TopicTile, useMedia } from '../kit';
import { changeOver, closesIn, compact, pct, useFiltered, useHistories, useMarkets } from '../data';

const hrefFor = (base, card) => `${base}/markets/${card.kind === 'group' ? card.answers[0].marketId : card.marketId}`;

const Delta = ({ value, className = '' }) => {
  if (value === null || value === undefined) return null;
  if (value === 0) return <span className={`text-[13px] font-semibold text-fg-muted ${className}`}>0</span>;
  const up = value > 0;
  return (
    <span className={`inline-flex items-center gap-0.5 text-[13px] font-semibold tabular-nums ${up ? 'text-yes' : 'text-no'} ${className}`}>
      <Glyph name={up ? 'arrowUp' : 'arrowDown'} size={13} stroke={2.5} />
      {Math.abs(value)}
    </span>
  );
};

// Semicircle gauge for a single chance value; the number sits on the arc's baseline, the label below it.
const Gauge = ({ p }) => {
  const len = Math.PI * 26;
  const tone = p >= 0.5 ? 'rgb(var(--yes))' : 'rgb(var(--no))';
  return (
    <div className='relative h-[52px] w-[64px] shrink-0' role='img' aria-label={`${pct(p)} chance`}>
      <svg viewBox='0 0 64 34' className='absolute inset-x-0 top-0 h-[34px] w-[64px]' aria-hidden='true'>
        <path d='M6 31a26 26 0 0 1 52 0' fill='none' style={{ stroke: 'rgb(var(--surface-3))' }} strokeWidth='4.5' strokeLinecap='round' />
        <path d='M6 31a26 26 0 0 1 52 0' fill='none' style={{ stroke: tone }} strokeWidth='4.5' strokeLinecap='round' strokeDasharray={`${len * p} ${len}`} />
      </svg>
      <span className='absolute inset-x-0 top-[19px] text-center text-[15px] font-bold leading-none tabular-nums text-fg' aria-hidden='true'>{pct(p)}</span>
      <span className='absolute inset-x-0 top-[39px] text-center text-[11px] font-medium leading-none text-fg-muted' aria-hidden='true'>chance</span>
    </div>
  );
};

const Pill = ({ tone, children }) => (
  <span className={`inline-flex h-7 min-w-[40px] items-center justify-center rounded-md px-2.5 text-[13px] font-semibold transition-colors ${tone === 'yes' ? 'bg-yes/15 text-yes group-hover/row:bg-yes group-hover/row:text-on-yes' : 'bg-no/15 text-no'}`}>
    {children}
  </span>
);

const CardFoot = ({ card, extra }) => (
  <div className='mt-auto flex items-center gap-3 pt-3 text-[13px] text-fg-muted'>
    <span className='tabular-nums'>{compact(card.volume)} Vol.</span>
    <span aria-hidden='true'>·</span>
    <span>{closesIn(card.closes)}</span>
    {extra}
    <Glyph name='bookmark' size={16} className='ml-auto' />
  </div>
);

const MarketCard = ({ base, card, history }) => {
  const href = hrefFor(base, card);
  if (card.kind === 'group') {
    const rest = card.answers.length - 3;
    return (
      <article className='group flex min-h-[196px] flex-col rounded-2xl border border-border-subtle bg-surface-1 p-4 transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-[0_6px_24px_-12px_rgb(0_0_0/0.45)]'>
        <Link to={href} className='flex items-start gap-3'>
          <TopicTile topic={card.topic} size={40} radius='rounded-[10px]' />
          <h3 className='line-clamp-2 text-[15px] font-semibold leading-[1.35] text-fg group-hover:underline group-hover:decoration-border-strong group-hover:underline-offset-2'>{card.title}</h3>
        </Link>
        <ul className='mt-3 space-y-1.5'>
          {card.answers.slice(0, 3).map((a) => (
            <li key={a.marketId} className='group/row flex items-center gap-2'>
              <span className='min-w-0 flex-1 truncate text-[14px] text-fg-secondary'>{a.label}</span>
              <span className='w-10 text-right text-[15px] font-bold tabular-nums text-fg'>{pct(a.p)}</span>
              <Pill tone='yes'>Yes</Pill>
              <Pill tone='no'>No</Pill>
            </li>
          ))}
        </ul>
        <CardFoot card={card} extra={rest > 0 ? <span className='font-medium text-fg-secondary'>+{rest} more</span> : null} />
      </article>
    );
  }
  return (
    <article className='group flex min-h-[196px] flex-col rounded-2xl border border-border-subtle bg-surface-1 p-4 transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-[0_6px_24px_-12px_rgb(0_0_0/0.45)]'>
      <div className='flex items-start gap-3'>
        <Link to={href} className='flex min-w-0 flex-1 items-start gap-3'>
          <TopicTile topic={card.topic} size={40} radius='rounded-[10px]' />
          <h3 className='line-clamp-2 text-[15px] font-semibold leading-[1.35] text-fg group-hover:underline group-hover:decoration-border-strong group-hover:underline-offset-2'>{card.title}</h3>
        </Link>
        <Gauge p={card.p} />
      </div>
      <div className='mt-2 h-10'>{history && <Sparkline history={history} height={40} color={card.p >= 0.5 ? 'rgb(var(--yes))' : 'rgb(var(--no))'} />}</div>
      <div className='mt-2 grid grid-cols-2 gap-2'>
        <Link to={href} className='inline-flex h-10 min-w-0 items-center justify-center truncate whitespace-nowrap rounded-[10px] bg-yes/15 px-2 text-[14px] font-semibold text-yes transition-colors hover:bg-yes hover:text-on-yes'>
          Buy {card.yesLabel}
        </Link>
        <Link to={href} className='inline-flex h-10 min-w-0 items-center justify-center truncate whitespace-nowrap rounded-[10px] bg-no/15 px-2 text-[14px] font-semibold text-no transition-colors hover:bg-no hover:text-on-no'>
          Buy {card.noLabel}
        </Link>
      </div>
      <CardFoot card={card} />
    </article>
  );
};

const Featured = ({ base, cards, histories }) => {
  const [i, setI] = useState(0);
  const wide = useMedia('(min-width: 1024px)');
  const card = cards[i % Math.max(cards.length, 1)];
  if (!card) return <div className='h-[420px] animate-pulse rounded-3xl bg-surface-1' />;
  const series = card.kind === 'group'
    ? card.answers.slice(0, 4).map((a) => ({ label: a.label, history: histories[a.marketId] || [] })).filter((s) => s.history.length)
    : [{ label: 'Yes', history: histories[card.marketId] || [] }];
  const delta = card.kind === 'binary' ? changeOver(histories[card.marketId]) : null;
  return (
    <section aria-label='Featured market' className='flex flex-col gap-5 rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-7'>
      <div className='flex items-start gap-4'>
        <TopicTile topic={card.topic} size={52} radius='rounded-xl' />
        <div className='min-w-0 flex-1'>
          <p className='text-[13px] font-medium text-fg-muted'>{card.topic.label} · {closesIn(card.closes)}</p>
          <Link to={hrefFor(base, card)} className='mt-0.5 block text-[22px] font-bold leading-tight tracking-[-0.015em] text-fg hover:underline sm:text-[26px]'>{card.title}</Link>
        </div>
      </div>
      <div className='grid flex-1 items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]'>
        <div className='flex flex-col'>
          {card.kind === 'group' ? (
            <ul className='divide-y divide-border-subtle'>
              {card.answers.slice(0, 4).map((a, k) => (
                <li key={a.marketId} className='flex items-center gap-3 py-3'>
                  <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: SERIES[k] }} aria-hidden='true' />
                  <span className='min-w-0 flex-1 truncate text-[16px] font-medium text-fg'>{a.label}</span>
                  <span className='text-[22px] font-bold tabular-nums text-fg'>{pct(a.p)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div>
              <p className='flex items-baseline gap-3'>
                <span className='text-[56px] font-bold leading-none tracking-[-0.03em] tabular-nums text-fg'>{pct(card.p)}</span>
                <span className='text-[16px] font-medium text-fg-secondary'>chance</span>
                <Delta value={delta} className='text-[15px]' />
              </p>
              <div className='mt-6 grid grid-cols-2 gap-3'>
                <Link to={hrefFor(base, card)} className='inline-flex h-12 items-center justify-center rounded-xl bg-yes text-[15px] font-semibold text-on-yes hover:bg-yes-hover'>Buy Yes · {pct(card.p)}</Link>
                <Link to={hrefFor(base, card)} className='inline-flex h-12 items-center justify-center rounded-xl bg-no text-[15px] font-semibold text-on-no hover:bg-no-hover'>Buy No · {pct(1 - card.p)}</Link>
              </div>
            </div>
          )}
          <dl className='flex gap-6 pt-6 text-[13px]'>
            <div><dt className='text-fg-muted'>Volume</dt><dd className='mt-0.5 font-semibold tabular-nums text-fg'>{compact(card.volume)} credits</dd></div>
            <div><dt className='text-fg-muted'>Traders</dt><dd className='mt-0.5 font-semibold tabular-nums text-fg'>{card.traders}</dd></div>
          </dl>
        </div>
        <div className='min-w-0'>{series.length > 0 && <BigChart series={series} height={wide ? 330 : 180} rangeClass='justify-end' />}</div>
      </div>
      <div className='mt-auto flex items-center justify-between border-t border-border-subtle pt-4'>
        <button type='button' onClick={() => setI((i - 1 + cards.length) % cards.length)} className='inline-flex items-center gap-1 text-[14px] font-medium text-fg-secondary hover:text-fg'>
          <Glyph name='chevronLeft' size={18} /> <span className='hidden max-w-[220px] truncate sm:inline'>{cards[(i - 1 + cards.length) % cards.length].title}</span>
        </button>
        <div className='flex gap-1.5' aria-hidden='true'>
          {cards.map((c, k) => <span key={c.id} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-fg' : 'w-1.5 bg-border-strong'}`} />)}
        </div>
        <button type='button' onClick={() => setI((i + 1) % cards.length)} className='inline-flex items-center gap-1 text-[14px] font-medium text-fg-secondary hover:text-fg'>
          <span className='hidden max-w-[220px] truncate sm:inline'>{cards[(i + 1) % cards.length].title}</span> <Glyph name='chevronRight' size={18} />
        </button>
      </div>
    </section>
  );
};

const RailList = ({ base, title, icon, rows }) => (
  <section className='rounded-3xl border border-border-subtle bg-surface-1 p-5'>
    <h2 className='mb-2 flex items-center gap-2 text-[17px] font-bold text-fg'>
      <Glyph name={icon} size={18} className='text-accent' /> {title}
    </h2>
    <ol>
      {rows.map(({ card, value, delta }, k) => (
        <li key={card.id}>
          <Link to={hrefFor(base, card)} className='-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-surface-2'>
            <span className='w-4 text-[13px] font-semibold tabular-nums text-fg-muted'>{k + 1}</span>
            <TopicTile topic={card.topic} size={32} radius='rounded-lg' />
            <span className='line-clamp-2 min-w-0 flex-1 text-[14px] font-medium leading-snug text-fg'>{card.title}</span>
            <span className='flex flex-col items-end'>
              <span className='text-[15px] font-bold tabular-nums text-fg'>{value}</span>
              {delta !== undefined && <Delta value={delta} />}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  </section>
);

const SORTS = {
  trending: (a, b) => b.volume - a.volume,
  new: (a, b) => new Date(b.market.createdAt) - new Date(a.market.createdAt),
  closing: (a, b) => new Date(a.closes) - new Date(b.closes),
};

const MarketsA = ({ base }) => {
  const { loading, cards } = useMarkets('active');
  const [topic, setTopic] = useState(null);
  const [sort, setSort] = useState('trending');
  const [query, setQuery] = useState('');
  const filtered = useFiltered(cards, topic, query);
  const sorted = useMemo(() => [...filtered].sort(SORTS[sort]), [filtered, sort]);
  const byVolume = useMemo(() => [...cards].sort(SORTS.trending), [cards]);
  const featured = useMemo(() => byVolume.slice(0, 6), [byVolume]);
  const historyIds = useMemo(() => {
    const ids = new Set();
    featured.forEach((c) => (c.kind === 'group' ? c.answers.slice(0, 4).forEach((a) => ids.add(a.marketId)) : ids.add(c.marketId)));
    byVolume.filter((c) => c.kind === 'binary').forEach((c) => ids.add(c.marketId));
    return [...ids];
  }, [featured, byVolume]);
  const histories = useHistories(historyIds);
  const movers = useMemo(() => cards
    .filter((c) => c.kind === 'binary' && histories[c.marketId])
    .map((card) => ({ card, value: pct(card.p), delta: changeOver(histories[card.marketId]) }))
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 4), [cards, histories]);
  const closing = useMemo(() => [...cards].sort(SORTS.closing).slice(0, 3).map((card) => ({ card, value: closesIn(card.closes) })), [cards]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT') {
        e.preventDefault();
        document.querySelector('input[type=search]')?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const browsing = topic || query;
  return (
    <div className='min-h-dvh bg-canvas pb-24 text-fg md:pb-16' style={{ fontFamily: '"Onest Variable", ui-sans-serif, system-ui, sans-serif' }}>
      <NavA base={base} query={query} onQuery={setQuery}>
        <TopicTabs base={base} topic={topic} onTopic={setTopic} sort={sort} onSort={setSort} />
      </NavA>
      <main className='mx-auto max-w-[1320px] px-4 pt-5 sm:px-6 sm:pt-7'>
        <label className='relative mb-5 block md:hidden'>
          <span className='sr-only'>Search markets</span>
          <Glyph name='search' size={18} className='pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-fg-muted' />
          <input type='search' value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search markets' className='h-12 w-full rounded-full bg-surface-2 pl-11 pr-4 text-[16px] text-fg placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-border-strong' />
        </label>
        {!browsing && (
          <div className='mb-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]'>
            <Featured base={base} cards={featured} histories={histories} />
            <div className='hidden flex-col gap-5 lg:flex'>
              <RailList base={base} title='Biggest movers' icon='bolt' rows={movers} />
              <RailList base={base} title='Closing soon' icon='clock' rows={closing} />
            </div>
          </div>
        )}
        <div className='mb-4 flex items-end justify-between gap-4'>
          <h1 className='text-[24px] font-bold tracking-[-0.02em] text-fg'>
            {query ? `Results for “${query}”` : topic ? cards.find((c) => c.topic.slug === topic)?.topic.label || 'Markets' : 'All markets'}
          </h1>
          <p className='text-[14px] text-fg-muted'>{sorted.length} markets</p>
        </div>
        {loading ? (
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
            {Array.from({ length: 8 }, (_, k) => <div key={k} className='h-[196px] animate-pulse rounded-2xl bg-surface-1' />)}
          </div>
        ) : (
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'>
            {sorted.map((card) => <MarketCard key={card.id} base={base} card={card} history={card.kind === 'binary' ? histories[card.marketId] : null} />)}
          </div>
        )}
      </main>
      <BottomTabsA base={base} />
    </div>
  );
};

export default MarketsA;
