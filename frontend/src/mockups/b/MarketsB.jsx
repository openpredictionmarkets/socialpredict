import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BigChart, Glyph, Sparkline, useMedia } from '../kit';
import { TOPICS, changeOver, closesIn, compact, pct, useFiltered, useHistories, useMarkets } from '../data';
import { DISPLAY, FONT_B, HeaderB, MobileBarB, Move, Split, Ticker } from './parts';

const TOPIC_TEXT = {
  amber: 'text-amber-600 dark:text-amber-300',
  emerald: 'text-emerald-700 dark:text-emerald-300',
  sky: 'text-sky-700 dark:text-sky-300',
  cyan: 'text-cyan-700 dark:text-cyan-300',
  rose: 'text-rose-700 dark:text-rose-300',
  teal: 'text-teal-700 dark:text-teal-300',
  lime: 'text-lime-700 dark:text-lime-300',
  orange: 'text-orange-700 dark:text-orange-300',
  slate: 'text-fg-muted',
};

const Kicker = ({ topic, children }) => (
  <p className='flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em]'>
    <span className={TOPIC_TEXT[topic.hue] || TOPIC_TEXT.slate}>{topic.label}</span>
    {children && <span className='text-fg-muted'>{children}</span>}
  </p>
);

const href = (base, card) => `${base}/markets/${card.kind === 'group' ? card.answers[0].marketId : card.marketId}`;
const lead = (card) => (card.kind === 'group' ? card.answers[0].p : card.p);

const Hero = ({ base, card, history, others }) => {
  const wide = useMedia('(min-width: 1024px)');
  if (!card) return <div className='h-[480px] animate-pulse border-b border-border-subtle bg-surface-1' />;
  const delta = changeOver(history);
  return (
    <section aria-label='Lead market' className='border-b border-border-subtle'>
      <div className='mx-auto grid max-w-[1400px] gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14 lg:py-12'>
        <div className='flex flex-col'>
          <Kicker topic={card.topic}>· Most traded · {closesIn(card.closes)}</Kicker>
          <Link to={href(base, card)} className='mt-4 block hover:underline hover:decoration-2 hover:underline-offset-4'>
            <h2 className='text-[44px] font-extrabold leading-[0.95] tracking-[-0.01em] text-fg sm:text-[64px] xl:text-[76px]' style={DISPLAY}>{card.title}</h2>
          </Link>
          <div className='mt-8 flex items-end gap-5'>
            <p className='text-[96px] font-extrabold leading-[0.8] tabular-nums tracking-[-0.03em] text-fg sm:text-[128px]' style={DISPLAY}>{pct(card.p)}</p>
            <div className='pb-1'>
              <p className='text-[15px] font-semibold text-fg-secondary'>chance of {card.yesLabel}</p>
              <p className='mt-1 flex items-center gap-1.5 text-[14px] text-fg-muted'><Move value={delta} size='text-[15px]' /> this week</p>
            </div>
          </div>
          <div className='mt-8 grid grid-cols-2 gap-3'>
            <Link to={href(base, card)} className='flex h-16 items-center justify-between rounded-xl bg-yes px-5 text-on-yes hover:bg-yes-hover'>
              <span className='truncate text-[18px] font-extrabold uppercase' style={DISPLAY}>{card.yesLabel}</span>
              <span className='text-[22px] font-extrabold tabular-nums' style={DISPLAY}>{pct(card.p)}</span>
            </Link>
            <Link to={href(base, card)} className='flex h-16 items-center justify-between rounded-xl bg-no px-5 text-on-no hover:bg-no-hover'>
              <span className='truncate text-[18px] font-extrabold uppercase' style={DISPLAY}>{card.noLabel}</span>
              <span className='text-[22px] font-extrabold tabular-nums' style={DISPLAY}>{pct(1 - card.p)}</span>
            </Link>
          </div>
          <p className='mt-4 text-[14px] text-fg-muted'>
            <span className='font-semibold tabular-nums text-fg-secondary'>{compact(card.volume)}</span> credits traded by <span className='font-semibold tabular-nums text-fg-secondary'>{card.traders}</span> people
          </p>
        </div>
        <div className='flex min-w-0 flex-col'>
          {history?.length > 1 && <BigChart series={[{ label: card.yesLabel, history }]} height={wide ? 280 : 200} />}
          <h3 className='mt-8 border-b border-border-subtle pb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-fg-muted'>Also on the board</h3>
          <ul className='divide-y divide-border-subtle'>
            {others.map((c) => (
              <li key={c.id}>
                <Link to={href(base, c)} className='group flex items-center gap-4 py-3.5'>
                  <div className='min-w-0 flex-1'>
                    <Kicker topic={c.topic} />
                    <p className='mt-1 line-clamp-2 text-[17px] font-bold leading-tight text-fg group-hover:underline'>{c.title}</p>
                  </div>
                  <span className='text-[34px] font-extrabold tabular-nums leading-none text-fg' style={DISPLAY}>{pct(lead(c))}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

const RailTile = ({ base, card, delta, foot }) => (
  <li className='w-[272px] shrink-0 snap-start'>
    <Link to={href(base, card)} className='group flex h-full flex-col rounded-xl border border-border-subtle bg-surface-1 p-4 transition-colors hover:border-border-strong hover:bg-surface-2'>
      <Kicker topic={card.topic} />
      <p className='mt-2 line-clamp-3 min-h-[3.6em] text-[20px] font-bold leading-[1.2] text-fg' style={DISPLAY}>{card.title}</p>
      <div className='mt-4 flex items-end justify-between'>
        <div>
          {card.kind === 'group' && <p className='mb-1 truncate text-[13px] font-semibold text-fg-secondary'>{card.answers[0].label}</p>}
          <p className='text-[40px] font-extrabold leading-none tabular-nums text-fg' style={DISPLAY}>{pct(lead(card))}</p>
        </div>
        {delta !== undefined && <Move value={delta} size='text-[15px]' />}
      </div>
      <Split p={lead(card)} className='mt-3 h-1.5' />
      <p className='mt-3 text-[13px] text-fg-muted'>{foot}</p>
    </Link>
  </li>
);

const Rail = ({ title, sub, children }) => {
  const ref = useRef(null);
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * 560, behavior: 'smooth' });
  return (
    <section className='mx-auto max-w-[1400px] px-4 pt-10 sm:px-8'>
      <div className='mb-4 flex items-end justify-between gap-4'>
        <div>
          <h2 className='text-[30px] font-extrabold uppercase leading-none text-fg sm:text-[36px]' style={DISPLAY}>{title}</h2>
          {sub && <p className='mt-1.5 text-[14px] text-fg-muted'>{sub}</p>}
        </div>
        <div className='hidden gap-2 sm:flex'>
          {[-1, 1].map((d) => (
            <button key={d} type='button' onClick={() => scroll(d)} aria-label={d < 0 ? `Scroll ${title} back` : `Scroll ${title} forward`} className='inline-flex h-10 w-10 items-center justify-center rounded-lg border border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'>
              <Glyph name={d < 0 ? 'chevronLeft' : 'chevronRight'} size={18} />
            </button>
          ))}
        </div>
      </div>
      <ul ref={ref} className='-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0'>{children}</ul>
    </section>
  );
};

const BoardRow = ({ base, card, rank, history, delta }) => {
  const p = lead(card);
  return (
    <li className='group relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 md:grid-cols-[32px_minmax(0,1fr)_120px_72px_64px_84px_176px] md:gap-x-5'>
      <span className='hidden text-[15px] font-bold tabular-nums text-fg-muted md:block'>{rank}</span>
      <div className='min-w-0'>
        <Kicker topic={card.topic}>· {closesIn(card.closes)}</Kicker>
        <Link to={href(base, card)} className='mt-1 block text-[17px] font-bold leading-snug text-fg after:absolute after:inset-0 hover:underline md:after:hidden'>
          {card.title}
        </Link>
        {card.kind === 'group' && <p className='mt-0.5 truncate text-[14px] text-fg-secondary'>Leading: <span className='font-semibold text-fg'>{card.answers[0].label}</span> · {card.answers.length} outcomes</p>}
      </div>
      <div className='hidden md:block'>{history ? <Sparkline history={history} height={36} color={delta >= 0 ? 'rgb(var(--yes))' : 'rgb(var(--no))'} /> : <span className='block h-[36px]' />}</div>
      <div className='text-right md:text-left'>
        <p className='text-[30px] font-extrabold leading-none tabular-nums text-fg' style={DISPLAY}>{pct(p)}</p>
        <Split p={p} className='mt-2 h-1 w-16 md:hidden' />
      </div>
      <div className='hidden md:block'><Move value={card.kind === 'group' ? null : delta} /></div>
      <p className='hidden text-[14px] font-semibold tabular-nums text-fg-secondary md:block'>{compact(card.volume)}</p>
      <div className='relative z-10 hidden grid-cols-2 gap-2 md:grid'>
        <Link to={href(base, card)} className='inline-flex h-10 items-center justify-center rounded-lg border border-yes/50 text-[14px] font-bold text-yes hover:bg-yes hover:text-on-yes'>Yes</Link>
        <Link to={href(base, card)} className='inline-flex h-10 items-center justify-center rounded-lg border border-no/50 text-[14px] font-bold text-no hover:bg-no hover:text-on-no'>No</Link>
      </div>
    </li>
  );
};

const MarketsB = ({ base }) => {
  const { loading, cards } = useMarkets('active');
  const [topic, setTopic] = useState(null);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const binaries = useMemo(() => cards.filter((c) => c.kind === 'binary'), [cards]);
  const histories = useHistories(useMemo(() => binaries.map((c) => c.marketId), [binaries]));
  const deltas = useMemo(() => Object.fromEntries(binaries.map((c) => [c.id, changeOver(histories[c.marketId])])), [binaries, histories]);
  const byVolume = useMemo(() => [...cards].sort((a, b) => b.volume - a.volume), [cards]);
  const leadCard = useMemo(() => byVolume.find((c) => c.kind === 'binary'), [byVolume]);
  const others = useMemo(() => byVolume.filter((c) => c !== leadCard).slice(0, 4), [byVolume, leadCard]);
  const movers = useMemo(() => binaries.filter((c) => deltas[c.id] !== null && deltas[c.id] !== undefined).sort((a, b) => Math.abs(deltas[b.id]) - Math.abs(deltas[a.id])).slice(0, 10), [binaries, deltas]);
  const closing = useMemo(() => [...cards].sort((a, b) => new Date(a.closes) - new Date(b.closes)).slice(0, 10), [cards]);
  const filtered = useFiltered(byVolume, topic, query);
  const counts = useMemo(() => cards.reduce((acc, c) => ({ ...acc, [c.topic.slug]: (acc[c.topic.slug] || 0) + 1 }), {}), [cards]);
  const browsing = topic || query;

  return (
    <div className='min-h-dvh bg-canvas pb-24 text-fg md:pb-20' style={FONT_B}>
      <Ticker base={base} items={movers.map((card) => ({ card, delta: deltas[card.id] }))} />
      <HeaderB base={base} onSearch={() => setSearching((s) => !s)} />
      {searching && (
        <div className='border-b border-border-subtle bg-surface-1'>
          <label className='mx-auto flex max-w-[1400px] items-center gap-3 px-4 sm:px-8'>
            <Glyph name='search' size={22} className='text-fg-muted' />
            <span className='sr-only'>Search markets</span>
            <input autoFocus type='search' value={query} onChange={(e) => setQuery(e.target.value)} placeholder='Search the board' className='h-16 w-full bg-transparent text-[22px] font-bold text-fg placeholder:text-fg-muted focus:outline-none' style={DISPLAY} />
          </label>
        </div>
      )}
      {!browsing && <Hero base={base} card={leadCard} history={leadCard && histories[leadCard.marketId]} others={others} />}
      {!browsing && (
        <>
          <Rail title='Biggest movers' sub='Largest change in chance over the last 7 days'>
            {movers.map((c) => <RailTile key={c.id} base={base} card={c} delta={deltas[c.id]} foot={`${compact(c.volume)} vol · ${c.traders} traders`} />)}
          </Rail>
          <Rail title='Closing soon' sub='Last chance to take a position'>
            {closing.map((c) => <RailTile key={c.id} base={base} card={c} foot={`Closes in ${closesIn(c.closes).replace(' left', '')}`} />)}
          </Rail>
        </>
      )}
      <section className='mx-auto max-w-[1400px] px-4 pt-12 sm:px-8'>
        <div className='flex flex-wrap items-end justify-between gap-4 border-b-2 border-fg pb-3'>
          <h1 className='text-[40px] font-extrabold uppercase leading-none text-fg sm:text-[52px]' style={DISPLAY}>
            {query ? `“${query}”` : topic ? TOPICS[topic].label : 'The board'}
          </h1>
          <p className='text-[14px] font-semibold text-fg-muted'>{filtered.length} open markets · by volume</p>
        </div>
        <div className='flex gap-2 overflow-x-auto border-b border-border-subtle py-3 [scrollbar-width:none]'>
          <button type='button' onClick={() => setTopic(null)} aria-pressed={!topic} className={`h-9 shrink-0 rounded-lg px-3.5 text-[14px] font-bold ${!topic ? 'bg-fg text-canvas' : 'bg-surface-2 text-fg-secondary hover:text-fg'}`}>All <span className='opacity-60'>{cards.length}</span></button>
          {Object.entries(TOPICS).filter(([slug]) => counts[slug]).map(([slug, t]) => (
            <button key={slug} type='button' onClick={() => setTopic(topic === slug ? null : slug)} aria-pressed={topic === slug} className={`h-9 shrink-0 rounded-lg px-3.5 text-[14px] font-bold ${topic === slug ? 'bg-fg text-canvas' : 'bg-surface-2 text-fg-secondary hover:text-fg'}`}>
              {t.label} <span className='opacity-60'>{counts[slug]}</span>
            </button>
          ))}
        </div>
        <div className='hidden grid-cols-[32px_minmax(0,1fr)_120px_72px_64px_84px_176px] gap-x-5 border-b border-border-subtle py-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-fg-muted md:grid'>
          <span>#</span><span>Market</span><span>30 days</span><span>Chance</span><span>7d</span><span>Volume</span><span className='text-center'>Trade</span>
        </div>
        {loading ? (
          <div className='space-y-3 pt-4'>{Array.from({ length: 6 }, (_, k) => <div key={k} className='h-16 animate-pulse rounded-lg bg-surface-1' />)}</div>
        ) : (
          <ol className='divide-y divide-border-subtle'>
            {filtered.map((c, k) => <BoardRow key={c.id} base={base} card={c} rank={k + 1} history={c.kind === 'binary' ? histories[c.marketId] : null} delta={deltas[c.id]} />)}
          </ol>
        )}
      </section>
      <MobileBarB base={base} />
    </div>
  );
};

export default MarketsB;
