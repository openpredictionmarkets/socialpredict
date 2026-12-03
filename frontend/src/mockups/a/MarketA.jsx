import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import NavA, { BottomTabsA } from './NavA';
import { BigChart, Glyph, SERIES, TopicTile } from '../kit';
import { outcomeLabel, changeOver, closesIn, compact, pct, shortDate, topicOf, useHistories, useMarket, useMarkets } from '../data';
import MarkdownLite from '../../components/markdown/MarkdownLite';

const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${m}m ago`;
  if (m < 1440) return `${Math.round(m / 60)}h ago`;
  return `${Math.round(m / 1440)}d ago`;
};

const Ticket = ({ title, topic, answerLabel, p, yesLabel = 'Yes', noLabel = 'No', marketId, className = '' }) => {
  const [side, setSide] = useState('buy');
  const [pick, setPick] = useState('YES');
  const [amount, setAmount] = useState(25);
  const price = pick === 'YES' ? p : 1 - p;
  const payout = price > 0 ? Math.round(amount / price) : 0;
  return (
    <section aria-label='Trade' className={`rounded-3xl border border-border-subtle bg-surface-1 p-5 ${className}`}>
      <div className='flex items-center gap-3'>
        <TopicTile topic={topic} size={40} radius='rounded-[10px]' />
        <div className='min-w-0'>
          <p className='truncate text-[13px] text-fg-muted'>{title}</p>
          <p className='truncate text-[15px] font-semibold text-fg'>{answerLabel || (pick === 'YES' ? yesLabel : noLabel)}</p>
        </div>
      </div>
      <div className='mt-4 flex gap-5 border-b border-border-subtle' role='tablist' aria-label='Order side'>
        {['buy', 'sell'].map((s) => (
          <button key={s} type='button' role='tab' aria-selected={side === s} onClick={() => setSide(s)} className={`relative pb-2.5 text-[15px] font-semibold capitalize ${side === s ? 'text-fg after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-fg' : 'text-fg-muted hover:text-fg'}`}>
            {s}
          </button>
        ))}
      </div>
      <div className='mt-4 grid grid-cols-2 gap-2.5' role='radiogroup' aria-label='Outcome'>
        {[['YES', yesLabel, p, 'yes'], ['NO', noLabel, 1 - p, 'no']].map(([v, label, q, tone]) => {
          const on = pick === v;
          const cls = tone === 'yes'
            ? on ? 'bg-yes text-on-yes border-yes' : 'bg-yes/10 text-yes border-transparent hover:bg-yes/20'
            : on ? 'bg-no text-on-no border-no' : 'bg-no/10 text-no border-transparent hover:bg-no/20';
          return (
            <button key={v} type='button' role='radio' aria-checked={on} onClick={() => setPick(v)} className={`flex h-14 flex-col items-center justify-center rounded-xl border text-[15px] font-semibold transition-colors ${cls}`}>
              <span>{label}</span>
              <span className='text-[13px] font-medium opacity-80 tabular-nums'>{pct(q)}</span>
            </button>
          );
        })}
      </div>
      <label className='mt-5 block'>
        <span className='flex items-center justify-between text-[14px] font-medium text-fg-secondary'>
          Amount <span className='text-[13px] text-fg-muted'>credits</span>
        </span>
        <span className='mt-2 flex items-center gap-2 rounded-xl border border-border-subtle bg-surface-2 px-4 focus-within:border-border-strong'>
          <Glyph name='coin' size={22} className='text-warning' />
          <input inputMode='numeric' value={amount} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '')) || 0)} className='h-14 w-full bg-transparent text-right text-[30px] font-bold tabular-nums text-fg focus:outline-none' aria-label='Amount in credits' />
        </span>
      </label>
      <div className='mt-2.5 flex gap-1.5'>
        {[1, 10, 25, 100].map((n) => (
          <button key={n} type='button' onClick={() => setAmount((a) => a + n)} className='flex-1 rounded-lg border border-border-subtle py-1.5 text-[13px] font-semibold text-fg-secondary hover:border-border-strong hover:text-fg'>+{n}</button>
        ))}
      </div>
      <dl className='mt-5 space-y-2 text-[14px]'>
        <div className='flex justify-between'><dt className='text-fg-muted'>Chance after trade</dt><dd className='font-semibold tabular-nums text-fg'>≈ {pct(Math.min(0.99, price + amount / 4000))}</dd></div>
        <div className='flex justify-between'><dt className='text-fg-muted'>Payout if {pick === 'YES' ? yesLabel : noLabel}</dt><dd className='font-semibold tabular-nums text-yes'>{payout.toLocaleString('en')} credits</dd></div>
      </dl>
      <Link to={`/markets/${marketId}`} className='mt-5 inline-flex h-12 w-full items-center justify-center rounded-xl bg-accent text-[16px] font-semibold text-on-accent hover:bg-accent-hover'>
        {side === 'buy' ? 'Buy' : 'Sell'} {pick === 'YES' ? yesLabel : noLabel}
      </Link>
      <p className='mt-3 text-center text-[12px] text-fg-muted'>Mockup: opens the current trade screen.</p>
    </section>
  );
};

const MarketA = ({ base }) => {
  const { marketId } = useParams();
  const { loading, details, history, bets, group } = useMarket(marketId);
  const { cards } = useMarkets('active');
  const [tab, setTab] = useState('activity');
  const answers = useMemo(() => (group?.answers || [])
    .map((a) => ({ marketId: a.marketId, label: a.answerLabel, p: Number(a.market?.lastProbability ?? 0.5), vol: a.market?.totalVolume || 0 }))
    .sort((x, y) => y.p - x.p), [group]);
  const groupHist = useHistories(answers.map((a) => a.marketId));
  const [selected, setSelected] = useState(null);

  if (loading || !details) {
    return <div className='min-h-dvh bg-canvas'><NavA base={base} /><div className='mx-auto mt-10 h-[520px] max-w-[1320px] animate-pulse rounded-3xl bg-surface-1 px-6' /></div>;
  }
  const m = details.market;
  const topic = topicOf(m);
  const isGroup = Boolean(group);
  const title = isGroup ? group.group.questionTitle : m.questionTitle;
  const p = history.length ? history[history.length - 1].p : Number(m.initialProbability ?? 0.5);
  const delta = changeOver(history);
  const series = isGroup
    ? answers.slice(0, 4).map((a) => ({ label: a.label, history: groupHist[a.marketId] || [] })).filter((s) => s.history.length)
    : [{ label: 'Yes', history }];
  const active = isGroup ? answers.find((a) => a.marketId === (selected ?? Number(marketId))) || answers[0] : null;
  const related = cards.filter((c) => c.topic.slug === topic.slug && c.title !== title).slice(0, 4);
  const volume = isGroup ? answers.reduce((s, a) => s + Number(a.vol), 0) : details.totalVolume;
  const yesLabel = outcomeLabel(m.yesLabel, 'Yes');
  const noLabel = outcomeLabel(m.noLabel, 'No');

  return (
    <div className='min-h-dvh bg-canvas pb-40 text-fg md:pb-16' style={{ fontFamily: '"Onest Variable", ui-sans-serif, system-ui, sans-serif' }}>
      <NavA base={base} />
      <main className='mx-auto grid max-w-[1320px] gap-8 px-4 pt-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-8'>
        <div className='min-w-0'>
          <nav aria-label='Breadcrumb' className='mb-4 flex items-center gap-1.5 text-[14px] text-fg-muted'>
            <Link to={base} className='hover:text-fg'>Markets</Link>
            <Glyph name='chevronRight' size={14} />
            <span>{topic.label}</span>
          </nav>
          <header className='flex items-start gap-4'>
            <TopicTile topic={topic} size={64} radius='rounded-2xl' />
            <div className='min-w-0 flex-1'>
              <h1 className='text-[24px] font-bold leading-tight tracking-[-0.02em] text-fg sm:text-[30px]'>{title}</h1>
              <p className='mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-fg-muted'>
                <span className='inline-flex items-center gap-1.5'><Glyph name='coin' size={15} /> {compact(volume)} Vol.</span>
                <span className='inline-flex items-center gap-1.5'><Glyph name='users' size={15} /> {details.numUsers} traders</span>
                <span className='inline-flex items-center gap-1.5'><Glyph name='clock' size={15} /> Closes {shortDate(m.resolutionDateTime)}</span>
              </p>
            </div>
            <div className='hidden gap-1 sm:flex'>
              {['share', 'bookmark'].map((g) => (
                <button key={g} type='button' aria-label={g === 'share' ? 'Share' : 'Save'} className='inline-flex h-10 w-10 items-center justify-center rounded-full text-fg-secondary hover:bg-surface-2 hover:text-fg'><Glyph name={g} size={18} /></button>
              ))}
            </div>
          </header>

          <section className='mt-6 rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-6'>
            {isGroup ? (
              <ul className='mb-4 flex flex-wrap gap-x-5 gap-y-1.5'>
                {series.map((s, i) => (
                  <li key={s.label} className='flex items-center gap-2 text-[14px] text-fg-secondary'>
                    <span className='h-2.5 w-2.5 rounded-full' style={{ background: SERIES[i] }} aria-hidden='true' />
                    {s.label} <span className='font-semibold tabular-nums text-fg'>{pct(answers[i]?.p)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className='mb-2 flex flex-wrap items-baseline gap-x-3'>
                <span className='text-[44px] font-bold leading-none tracking-[-0.03em] tabular-nums text-fg'>{pct(p)}</span>
                <span className='text-[16px] font-medium text-fg-secondary'>chance of {yesLabel}</span>
                {delta !== null && (
                  <span className={`inline-flex items-center gap-0.5 text-[15px] font-semibold ${delta >= 0 ? 'text-yes' : 'text-no'}`}>
                    <Glyph name={delta >= 0 ? 'arrowUp' : 'arrowDown'} size={14} stroke={2.5} /> {Math.abs(delta)} pts this week
                  </span>
                )}
              </p>
            )}
            <BigChart series={series} height={300} />
          </section>

          {isGroup && (
            <section className='mt-6 overflow-hidden rounded-3xl border border-border-subtle bg-surface-1'>
              <div className='grid grid-cols-[minmax(0,1fr)_auto] border-b border-border-subtle px-5 py-3 text-[13px] font-medium text-fg-muted sm:grid-cols-[minmax(0,1fr)_96px_240px]'>
                <span>Outcome</span><span className='text-right sm:text-center'>Chance</span><span className='hidden sm:block' />
              </div>
              <ul className='divide-y divide-border-subtle'>
                {answers.map((a, i) => (
                  <li key={a.marketId}>
                    <div className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_96px_240px] ${active?.marketId === a.marketId ? 'bg-surface-2' : ''}`}>
                      <button type='button' onClick={() => setSelected(a.marketId)} className='flex min-w-0 items-center gap-3 text-left'>
                        <span className='h-2.5 w-2.5 shrink-0 rounded-full' style={{ background: SERIES[i] || 'rgb(var(--border-strong))' }} aria-hidden='true' />
                        <span className='min-w-0'>
                          <span className='block truncate text-[16px] font-semibold text-fg'>{a.label}</span>
                          <span className='text-[13px] text-fg-muted'>{compact(a.vol)} Vol.</span>
                        </span>
                      </button>
                      <span className='text-right text-[24px] font-bold tabular-nums text-fg sm:text-center'>{pct(a.p)}</span>
                      <div className='col-span-2 grid grid-cols-2 gap-2 sm:col-span-1'>
                        <button type='button' onClick={() => setSelected(a.marketId)} className='h-11 rounded-xl bg-yes/15 text-[14px] font-semibold text-yes hover:bg-yes hover:text-on-yes'>Buy Yes {pct(a.p)}</button>
                        <button type='button' onClick={() => setSelected(a.marketId)} className='h-11 rounded-xl bg-no/15 text-[14px] font-semibold text-no hover:bg-no hover:text-on-no'>Buy No {pct(1 - a.p)}</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className='mt-8'>
            <div className='flex gap-6 border-b border-border-subtle' role='tablist' aria-label='Market details'>
              {[['activity', 'Activity'], ['rules', 'Rules'], ['holders', 'Top holders']].map(([id, label]) => (
                <button key={id} type='button' role='tab' aria-selected={tab === id} onClick={() => setTab(id)} className={`relative pb-3 text-[16px] font-semibold ${tab === id ? 'text-fg after:absolute after:inset-x-0 after:-bottom-px after:h-[2px] after:bg-fg' : 'text-fg-muted hover:text-fg'}`}>
                  {label}
                </button>
              ))}
            </div>
            {tab === 'activity' && (
              <ul className='divide-y divide-border-subtle'>
                {[...bets].reverse().slice(0, 12).map((b, k) => (
                  <li key={`${b.placedAt}-${k}`} className='flex items-center gap-3 py-3.5'>
                    <span className='inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-3 text-[13px] font-bold uppercase text-fg'>{b.username.slice(-2)}</span>
                    <p className='min-w-0 flex-1 text-[15px] text-fg-secondary'>
                      <Link to={`/user/${b.username}`} className='font-semibold text-fg hover:underline'>{b.username}</Link>{' '}
                      {b.amount < 0 ? 'sold' : 'bought'}{' '}
                      <span className={`font-semibold ${b.outcome === 'YES' ? 'text-yes' : 'text-no'}`}>{b.outcome === 'YES' ? yesLabel : noLabel}</span>{' '}
                      for <span className='font-semibold tabular-nums text-fg'>{Math.abs(b.amount)}</span> credits at {pct(b.probability)}
                    </p>
                    <span className='shrink-0 text-[13px] text-fg-muted'>{ago(b.placedAt)}</span>
                  </li>
                ))}
              </ul>
            )}
            {tab === 'rules' && (
              <div className='max-w-[68ch] py-5 text-[16px] leading-7 text-fg-secondary'>
                <MarkdownLite className='text-[16px] leading-7'>{(isGroup ? group.group.description : m.description) || 'No resolution criteria provided.'}</MarkdownLite>
                <dl className='mt-6 grid grid-cols-2 gap-4 text-[14px] sm:grid-cols-3'>
                  <div><dt className='text-fg-muted'>Created</dt><dd className='mt-1 font-semibold text-fg'>{shortDate(m.createdAt)}</dd></div>
                  <div><dt className='text-fg-muted'>Closes</dt><dd className='mt-1 font-semibold text-fg'>{shortDate(m.resolutionDateTime)}</dd></div>
                  <div><dt className='text-fg-muted'>Creator</dt><dd className='mt-1 font-semibold text-fg'>@{m.creatorUsername}</dd></div>
                </dl>
              </div>
            )}
            {tab === 'holders' && <p className='py-6 text-[15px] text-fg-muted'>Top holders would list the largest Yes and No positions (positions endpoint).</p>}
          </section>
        </div>

        <aside className='hidden lg:block'>
          <div className='sticky top-[92px] space-y-5'>
            <Ticket title={title} topic={topic} answerLabel={active?.label} p={active ? active.p : p} yesLabel={isGroup ? 'Yes' : yesLabel} noLabel={isGroup ? 'No' : noLabel} marketId={active?.marketId || m.id} />
            {related.length > 0 && (
              <section className='rounded-3xl border border-border-subtle bg-surface-1 p-5'>
                <h2 className='mb-2 text-[16px] font-bold text-fg'>More in {topic.label}</h2>
                <ul>
                  {related.map((c) => (
                    <li key={c.id}>
                      <Link to={`${base}/markets/${c.kind === 'group' ? c.answers[0].marketId : c.marketId}`} className='-mx-2 flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-surface-2'>
                        <TopicTile topic={c.topic} size={32} radius='rounded-lg' />
                        <span className='line-clamp-2 min-w-0 flex-1 text-[14px] font-medium leading-snug text-fg'>{c.title}</span>
                        <span className='text-[15px] font-bold tabular-nums text-fg'>{pct(c.kind === 'group' ? c.answers[0].p : c.p)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </aside>
      </main>

      <div className='fixed inset-x-0 bottom-16 z-sticky border-t border-border-subtle bg-canvas px-4 py-3 md:bottom-0 lg:hidden'>
        {active && <p className='mx-auto mb-2 max-w-xl truncate text-[13px] font-semibold text-fg-secondary'>{active.label}</p>}
        <div className='mx-auto grid max-w-xl grid-cols-2 gap-2.5'>
          <Link to={`/markets/${active?.marketId || m.id}`} className='inline-flex h-12 items-center justify-center rounded-xl bg-yes text-[15px] font-semibold text-on-yes'>Buy {isGroup ? 'Yes' : yesLabel} · {pct(active ? active.p : p)}</Link>
          <Link to={`/markets/${active?.marketId || m.id}`} className='inline-flex h-12 items-center justify-center rounded-xl bg-no text-[15px] font-semibold text-on-no'>Buy {isGroup ? 'No' : noLabel} · {pct(1 - (active ? active.p : p))}</Link>
        </div>
      </div>
      <BottomTabsA base={base} />
    </div>
  );
};

export default MarketA;
