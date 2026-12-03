import { useEffect, useMemo, useState } from 'react';
import { API_URL } from '../config';

const getJson = async (path) => {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`${res.status} ${path}`);
  const body = await res.json();
  return body && body.ok !== undefined && body.result !== undefined ? body.result : body;
};

export const TOPICS = {
  crypto: { label: 'Crypto', icon: 'coin', hue: 'amber' },
  sports: { label: 'Sports', icon: 'trophy', hue: 'emerald' },
  politics: { label: 'Politics', icon: 'landmark', hue: 'sky' },
  tech: { label: 'Tech', icon: 'cpu', hue: 'cyan' },
  culture: { label: 'Culture', icon: 'film', hue: 'rose' },
  science: { label: 'Science', icon: 'flask', hue: 'teal' },
  economy: { label: 'Economy', icon: 'trend', hue: 'lime' },
  esports: { label: 'Esports', icon: 'gamepad', hue: 'orange' },
};
export const topicOf = (market) => {
  const slug = market?.tags?.[0]?.slug;
  return { slug, ...(TOPICS[slug] || { label: market?.tags?.[0]?.displayName || 'General', icon: 'spark', hue: 'slate' }) };
};

// One card per market; child markets of a group collapse into a single multi-outcome card.
export const toCards = (rows = []) => {
  const groups = new Map();
  const cards = [];
  rows.forEach((row) => {
    const m = row.market;
    if (m.lifecycleStatus && m.lifecycleStatus !== 'published') return;
    const g = m.marketGroup;
    const p = Number(row.lastProbability ?? m.initialProbability ?? 0.5);
    if (g?.id) {
      if (!groups.has(g.id)) {
        const card = { kind: 'group', id: `g${g.id}`, groupId: g.id, title: g.questionTitle, market: m, topic: topicOf(m), closes: g.resolutionDateTime || m.resolutionDateTime, volume: 0, traders: 0, answers: [] };
        groups.set(g.id, card);
        cards.push(card);
      }
      const card = groups.get(g.id);
      card.answers.push({ marketId: m.id, label: g.answerLabel || m.questionTitle, p });
      card.volume += Number(row.totalVolume || 0);
      card.traders = Math.max(card.traders, Number(row.numUsers || 0));
      return;
    }
    cards.push({ kind: 'binary', id: `m${m.id}`, marketId: m.id, title: m.questionTitle, market: m, topic: topicOf(m), closes: m.resolutionDateTime, p, volume: Number(row.totalVolume || 0), traders: Number(row.numUsers || 0), yesLabel: outcomeLabel(m.yesLabel, 'Yes'), noLabel: outcomeLabel(m.noLabel, 'No'), resolved: m.isResolved });
  });
  cards.forEach((c) => c.answers?.sort((a, b) => b.p - a.p));
  return cards;
};

export const useMarkets = (status = 'active') => {
  const [state, setState] = useState({ loading: true, cards: [], error: null });
  useEffect(() => {
    let live = true;
    getJson(`/v0/markets/${status}`)
      .then((d) => live && setState({ loading: false, cards: toCards(d.markets || []), error: null }))
      .catch((error) => live && setState({ loading: false, cards: [], error }));
    return () => { live = false; };
  }, [status]);
  return state;
};

const normalize = (changes = []) => changes
  .map((c) => ({ t: new Date(c.timestamp || c.Timestamp).getTime(), p: Number(c.probability ?? c.Probability) }))
  .filter((c) => Number.isFinite(c.t) && Number.isFinite(c.p))
  .sort((a, b) => a.t - b.t);

// Probability history per market. The list endpoint has no history, so this costs one request per market.
export const useHistories = (marketIds = []) => {
  const key = marketIds.join(',');
  const [map, setMap] = useState({});
  useEffect(() => {
    let live = true;
    marketIds.forEach((id) => {
      getJson(`/v0/markets/${id}`)
        .then((d) => live && setMap((cur) => ({ ...cur, [id]: normalize(d.probabilityChanges) })))
        .catch(() => {});
    });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return map;
};

export const useMarket = (id) => {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    setState({ loading: true });
    Promise.all([getJson(`/v0/markets/${id}`), getJson(`/v0/markets/bets/${id}`).catch(() => [])])
      .then(async ([d, bets]) => {
        const group = d.market?.marketGroup?.id ? await getJson(`/v0/market-groups/${d.market.marketGroup.id}`).catch(() => null) : null;
        if (live) setState({ loading: false, details: d, history: normalize(d.probabilityChanges), bets: Array.isArray(bets) ? bets : [], group });
      })
      .catch((error) => live && setState({ loading: false, error }));
    return () => { live = false; };
  }, [id]);
  return state;
};

// Change in percentage points over the last `ms`, from a history series.
export const changeOver = (history, ms = 7 * 86400000) => {
  if (!history?.length) return null;
  const now = history[history.length - 1];
  const cutoff = Date.now() - ms;
  const before = [...history].reverse().find((h) => h.t <= cutoff) || history[0];
  return Math.round((now.p - before.p) * 100);
};

export const useFiltered = (cards, topic, query) => useMemo(() => {
  const q = query.trim().toLowerCase();
  return cards.filter((c) => (!topic || c.topic.slug === topic) && (!q || c.title.toLowerCase().includes(q) || c.answers?.some((a) => a.label.toLowerCase().includes(q))));
}, [cards, topic, query]);

export const compact = (n) => new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(Number(n) || 0);
// Custom outcome labels arrive as e.g. "MOON 📈"; drop pictographs and shouting for display.
export const outcomeLabel = (raw, fallback) => {
  const clean = String(raw || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').replace(/\s+/g, ' ').trim();
  if (!clean || clean.toUpperCase() === fallback.toUpperCase()) return fallback;
  return clean === clean.toUpperCase() ? clean.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) : clean;
};

export const pct = (p) => `${Math.round((Number(p) || 0) * 100)}%`;
export const closesIn = (iso) => {
  if (!iso) return '';
  const d = new Date(iso).getTime() - Date.now();
  if (d < 0) return 'Closed';
  const days = Math.round(d / 86400000);
  if (days < 1) return 'Closes today';
  if (days < 45) return `${days}d left`;
  if (days < 540) return `${Math.round(days / 30)}mo left`;
  return `${Math.round(days / 365)}y left`;
};
export const shortDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' }) : '');
