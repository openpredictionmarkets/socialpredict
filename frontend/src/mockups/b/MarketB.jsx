import React, { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BigChart, Glyph, SERIES, useMedia } from '../kit';
import { changeOver, closesIn, compact, outcomeLabel, pct, shortDate, topicOf, useHistories, useMarket } from '../data';
import MarkdownLite from '../../components/markdown/MarkdownLite';
import { DISPLAY, FONT_B, HeaderB, MobileBarB, Move, Split } from './parts';

const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 60) return `${m}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  return `${Math.round(m / 1440)}d`;
};

const OrderStrip = ({ p, yesLabel, noLabel, marketId, answer }) => {
  const [pick, setPick] = useState('YES');
  const [amount, setAmount] = useState(50);
  const price = pick === 'YES' ? p : 1 - p;
  const payout = price > 0 ? Math.round(amount / price) : 0;
  return (
    <section aria-label='Place an order' className='rounded-2xl border-2 border-fg/90 p-4 sm:p-5'>
      <div className='flex flex-wrap items-baseline justify-between gap-2'>
        <h2 className='text-[22px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>Take a position{answer ? `: ${answer}` : ''}</h2>
        <p className='text-[13px] text-fg-muted'>Mockup: the button opens the current trade screen.</p>
      </div>
      <div className='mt-4 grid gap-3 lg:grid-cols-[1fr_1fr_1.1fr_auto]'>
        {[['YES', yesLabel, p, 'yes'], ['NO', noLabel, 1 - p, 'no']].map(([v, label, q, tone]) => {
          const on = pick === v;
          const cls = tone === 'yes'
            ? on ? 'bg-yes text-on-yes' : 'bg-yes/10 text-yes hover:bg-yes/20'
            : on ? 'bg-no text-on-no' : 'bg-no/10 text-no hover:bg-no/20';
          return (
            <button key={v} type='button' aria-pressed={on} onClick={() => setPick(v)} className={`flex h-[72px] items-center justify-between rounded-xl px-5 transition-colors ${cls}`}>
              <span className='truncate text-[22px] font-extrabold uppercase' style={DISPLAY}>{label}</span>
              <span className='text-[34px] font-extrabold tabular-nums' style={DISPLAY}>{pct(q)}</span>
            </button>
          );
        })}
        <div className='flex h-[72px] items-center gap-2 rounded-xl bg-surface-2 px-4'>
          <label className='flex min-w-0 flex-1 flex-col'>
            <span className='text-[11px] font-bold uppercase tracking-[0.08em] text-fg-muted'>Credits</span>
            <input inputMode='numeric' value={amount} onChange={(e) => setAmount(Number(e.target.value.replace(/\D/g, '')) || 0)} className='w-full bg-transparent text-[30px] font-extrabold tabular-nums leading-none text-fg focus:outline-none' style={DISPLAY} />
          </label>
          <div className='flex gap-1'>
            {[10, 50, 100].map((n) => (
              <button key={n} type='button' onClick={() => setAmount((a) => a + n)} className='h-8 rounded-md bg-surface-3 px-2 text-[12px] font-bold text-fg-secondary hover:text-fg'>+{n}</button>
            ))}
          </div>
        </div>
        <Link to={`/markets/${marketId}`} className='flex h-[72px] flex-col items-center justify-center rounded-xl bg-accent px-8 text-on-accent hover:bg-accent-hover'>
          <span className='text-[20px] font-extrabold uppercase leading-none' style={DISPLAY}>Buy {pick === 'YES' ? yesLabel : noLabel}</span>
          <span className='mt-1 text-[12px] font-semibold opacity-90'>Pays {payout.toLocaleString('en')} if right</span>
        </Link>
      </div>
    </section>
  );
};

const Fact = ({ label, children }) => (
  <div className='flex items-baseline justify-between gap-4 border-b border-border-subtle py-3'>
    <dt className='text-[13px] font-bold uppercase tracking-[0.08em] text-fg-muted'>{label}</dt>
    <dd className='text-right text-[15px] font-semibold tabular-nums text-fg'>{children}</dd>
  </div>
);

const MarketB = ({ base }) => {
  const { marketId } = useParams();
  const { loading, details, history, bets, group } = useMarket(marketId);
  const wide = useMedia('(min-width: 768px)');
  const answers = useMemo(() => (group?.answers || [])
    .map((a) => ({ marketId: a.marketId, label: a.answerLabel, p: Number(a.market?.lastProbability ?? 0.5), vol: Number(a.market?.totalVolume || 0) }))
    .sort((x, y) => y.p - x.p), [group]);
  const groupHist = useHistories(useMemo(() => answers.map((a) => a.marketId), [answers]));
  const [selected, setSelected] = useState(null);

  if (loading || !details) {
    return <div className='min-h-dvh bg-canvas' style={FONT_B}><HeaderB base={base} /><div className='mx-auto mt-10 h-[520px] max-w-[1400px] animate-pulse bg-surface-1' /></div>;
  }
  const m = details.market;
  const topic = topicOf(m);
  const isGroup = Boolean(group);
  const title = isGroup ? group.group.questionTitle : m.questionTitle;
  const p = history.length ? history[history.length - 1].p : Number(m.initialProbability ?? 0.5);
  const delta = changeOver(history);
  const yesLabel = isGroup ? 'Yes' : outcomeLabel(m.yesLabel, 'Yes');
  const noLabel = isGroup ? 'No' : outcomeLabel(m.noLabel, 'No');
  const active = isGroup ? answers.find((a) => a.marketId === (selected ?? Number(marketId))) || answers[0] : null;
  const series = isGroup
    ? answers.slice(0, 4).map((a) => ({ label: a.label, history: groupHist[a.marketId] || [] })).filter((s) => s.history.length)
    : [{ label: yesLabel, history }];
  const volume = isGroup ? answers.reduce((s, a) => s + a.vol, 0) : details.totalVolume;
  const tradeP = active ? active.p : p;
  const tradeId = active?.marketId || m.id;

  return (
    <div className='min-h-dvh bg-canvas pb-40 text-fg md:pb-20' style={FONT_B}>
      <HeaderB base={base} />
      <main className='mx-auto max-w-[1400px] px-4 sm:px-8'>
        <div className='flex items-center justify-between pt-6'>
          <Link to={base} className='inline-flex items-center gap-1 text-[14px] font-bold uppercase tracking-[0.06em] text-fg-muted hover:text-fg'>
            <Glyph name='chevronLeft' size={16} stroke={2.5} /> The board
          </Link>
          <div className='flex gap-1'>
            {[['share', 'Share'], ['bookmark', 'Save']].map(([g, label]) => (
              <button key={g} type='button' aria-label={label} className='inline-flex h-10 w-10 items-center justify-center rounded-lg text-fg-secondary hover:bg-surface-2 hover:text-fg'><Glyph name={g} size={18} /></button>
            ))}
          </div>
        </div>

        <header className='grid gap-6 border-b-2 border-fg pb-8 pt-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16'>
          <div>
            <p className='text-[12px] font-bold uppercase tracking-[0.1em] text-fg-muted'>{topic.label} · Closes {shortDate(m.resolutionDateTime)} · {closesIn(m.resolutionDateTime)}</p>
            <h1 className='mt-3 max-w-[18ch] text-[42px] font-extrabold leading-[0.95] tracking-[-0.01em] text-fg sm:text-[64px] xl:text-[80px]' style={DISPLAY}>{title}</h1>
          </div>
          {isGroup ? (
            <div className='lg:text-right'>
              <p className='text-[12px] font-bold uppercase tracking-[0.1em] text-fg-muted'>Leading</p>
              <p className='mt-1 text-[28px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>{answers[0]?.label}</p>
              <p className='mt-1 text-[88px] font-extrabold leading-[0.85] tabular-nums tracking-[-0.03em] text-fg' style={DISPLAY}>{pct(answers[0]?.p)}</p>
            </div>
          ) : (
            <div className='lg:text-right'>
              <p className='text-[112px] font-extrabold leading-[0.8] tabular-nums tracking-[-0.03em] text-fg sm:text-[144px]' style={DISPLAY}>{pct(p)}</p>
              <p className='mt-3 flex items-center gap-2 text-[15px] font-semibold text-fg-secondary lg:justify-end'>chance of {yesLabel} <Move value={delta} size='text-[15px]' /> <span className='text-fg-muted'>7d</span></p>
            </div>
          )}
        </header>

        <section className='py-8'>
          {isGroup && (
            <ul className='mb-5 flex flex-wrap gap-x-6 gap-y-2'>
              {series.map((s, i) => (
                <li key={s.label} className='flex items-center gap-2 text-[14px] font-semibold text-fg-secondary'>
                  <span className='h-1 w-5 rounded-full' style={{ background: SERIES[i] }} aria-hidden='true' /> {s.label}
                </li>
              ))}
            </ul>
          )}
          <BigChart series={series} height={wide ? 380 : 240} />
        </section>

        {isGroup && (
          <section aria-label='Outcomes' className='mb-8'>
            <h2 className='border-b border-border-subtle pb-2 text-[12px] font-bold uppercase tracking-[0.1em] text-fg-muted'>{answers.length} outcomes</h2>
            <ol className='divide-y divide-border-subtle'>
              {answers.map((a, i) => {
                const on = active?.marketId === a.marketId;
                return (
                  <li key={a.marketId} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 py-4 md:grid-cols-[40px_minmax(0,1fr)_200px_100px_200px] ${on ? 'bg-surface-1 md:-mx-4 md:px-4' : ''}`}>
                    <span className='hidden text-[28px] font-extrabold tabular-nums text-fg-muted md:block' style={DISPLAY}>{i + 1}</span>
                    <button type='button' onClick={() => setSelected(a.marketId)} className='min-w-0 text-left'>
                      <span className='block truncate text-[24px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>{a.label}</span>
                      <span className='mt-1 block text-[13px] text-fg-muted'>{compact(a.vol)} credits traded</span>
                    </button>
                    <Split p={a.p} className='hidden h-2 md:flex' />
                    <span className='text-right text-[44px] font-extrabold leading-none tabular-nums text-fg' style={DISPLAY}>{pct(a.p)}</span>
                    <div className='col-span-2 grid grid-cols-2 gap-2 md:col-span-1'>
                      <button type='button' onClick={() => setSelected(a.marketId)} className='h-11 rounded-lg border border-yes/50 text-[14px] font-bold text-yes hover:bg-yes hover:text-on-yes'>Yes {pct(a.p)}</button>
                      <button type='button' onClick={() => setSelected(a.marketId)} className='h-11 rounded-lg border border-no/50 text-[14px] font-bold text-no hover:bg-no hover:text-on-no'>No {pct(1 - a.p)}</button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        <div className='hidden md:block'>
          <OrderStrip key={tradeId} p={tradeP} yesLabel={yesLabel} noLabel={noLabel} marketId={tradeId} answer={active?.label} />
        </div>

        <div className='grid gap-10 pt-12 lg:grid-cols-[300px_minmax(0,1fr)_minmax(0,1fr)] lg:gap-12'>
          <section>
            <h2 className='mb-2 text-[26px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>The numbers</h2>
            <dl>
              <Fact label='Volume'>{compact(volume)} credits</Fact>
              <Fact label='Traders'>{details.numUsers}</Fact>
              <Fact label='Opened'>{shortDate(m.createdAt)}</Fact>
              <Fact label='Closes'>{shortDate(m.resolutionDateTime)}</Fact>
              <Fact label='Creator'><Link to={`/user/${m.creatorUsername}`} className='hover:underline'>@{m.creatorUsername}</Link></Fact>
            </dl>
          </section>
          <section>
            <h2 className='mb-4 text-[26px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>How it resolves</h2>
            <div className='max-w-[60ch] text-[16px] leading-7 text-fg-secondary'>
              <MarkdownLite className='text-[16px] leading-7'>{(isGroup ? group.group.description : m.description) || 'No resolution criteria provided.'}</MarkdownLite>
            </div>
          </section>
          <section>
            <h2 className='mb-2 text-[26px] font-extrabold uppercase leading-none text-fg' style={DISPLAY}>Latest trades</h2>
            <ol>
              {[...bets].reverse().slice(0, 10).map((b, k) => (
                <li key={`${b.placedAt}-${k}`} className='grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 border-b border-border-subtle py-2.5 text-[14px]'>
                  <Link to={`/user/${b.username}`} className='truncate font-semibold text-fg hover:underline'>{b.username}</Link>
                  <span className={`rounded px-1.5 py-0.5 text-[12px] font-bold uppercase tracking-[0.04em] ${b.outcome === 'YES' ? 'bg-yes/15 text-yes' : 'bg-no/15 text-no'}`}>{b.amount < 0 ? 'Sell' : 'Buy'} {b.outcome === 'YES' ? yesLabel : noLabel}</span>
                  <span className='w-24 text-right tabular-nums text-fg-secondary'>{Math.abs(b.amount)} <span className='text-fg-muted'>· {ago(b.placedAt)}</span></span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </main>

      <div className='fixed inset-x-0 bottom-16 z-sticky border-t border-border-subtle bg-canvas px-4 py-3 md:hidden'>
        {active && <p className='mb-2 truncate text-[12px] font-bold uppercase tracking-[0.08em] text-fg-muted'>{active.label}</p>}
        <div className='grid grid-cols-2 gap-2.5'>
          <Link to={`/markets/${tradeId}`} className='flex h-14 items-center justify-between rounded-xl bg-yes px-4 text-on-yes'>
            <span className='truncate text-[18px] font-extrabold uppercase' style={DISPLAY}>{yesLabel}</span>
            <span className='text-[22px] font-extrabold tabular-nums' style={DISPLAY}>{pct(tradeP)}</span>
          </Link>
          <Link to={`/markets/${tradeId}`} className='flex h-14 items-center justify-between rounded-xl bg-no px-4 text-on-no'>
            <span className='truncate text-[18px] font-extrabold uppercase' style={DISPLAY}>{noLabel}</span>
            <span className='text-[22px] font-extrabold tabular-nums' style={DISPLAY}>{pct(1 - tradeP)}</span>
          </Link>
        </div>
      </div>
      <MobileBarB base={base} />
    </div>
  );
};

export default MarketB;
