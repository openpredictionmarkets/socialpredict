// Visual identity for a market topic (its first tag): an icon from keywords, and the colour the admin
// picked for the tag; tags without one get a stable hue derived from the slug.
export interface Topic {
  slug: string;
  label: string;
  icon: string;
  hue: string;
}

export interface TopicTag {
  slug?: string;
  displayName?: string;
  label?: string;
  colorKey?: string;
}

const KEYWORDS: Array<[RegExp, string, string]> = [
  [/esport|gaming|game/, 'gamepad', 'orange'],
  [/crypto|bitcoin|btc|\beth\b|coin|defi/, 'coin', 'amber'],
  [/sport|football|soccer|nba|nfl|tennis|cycling|olymp|f1|racing|golf/, 'trophy', 'emerald'],
  [/politic|election|government|policy|vote/, 'landmark', 'sky'],
  [/tech|\bai\b|software|apple|space|computing/, 'cpu', 'cyan'],
  [/culture|film|movie|music|\btv\b|celebrity|entertain|\bart\b/, 'film', 'rose'],
  [/science|health|climate|medicine|research/, 'flask', 'teal'],
  [/econom|finance|market|stock|business|rates/, 'trend', 'lime'],
  [/world|global|international|geo/, 'globe', 'sky'],
];

const HUES = ['amber', 'emerald', 'sky', 'cyan', 'rose', 'teal', 'lime', 'orange'];

const hash = (text: string) => [...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const GENERAL_TOPIC: Topic = { slug: '', label: 'General', icon: 'spark', hue: 'slate' };

export const topicForTag = (tag: TopicTag | null | undefined): Topic => {
  if (!tag?.slug) return GENERAL_TOPIC;
  const label = tag.displayName || tag.label || tag.slug;
  const key = `${tag.slug} ${label}`.toLowerCase();
  const match = KEYWORDS.find(([re]) => re.test(key));
  return {
    slug: tag.slug,
    label,
    icon: match ? match[1] : 'spark',
    hue: TOPIC_TILE_CLASS[String(tag.colorKey || '').toLowerCase()] ? String(tag.colorKey).toLowerCase() : match ? match[2] : HUES[hash(tag.slug) % HUES.length],
  };
};

export const topicForMarket = (market: { tags?: Array<TopicTag | null | undefined> | null } | null | undefined) => topicForTag(market?.tags?.[0]);

// Tinted tile + strong glyph colour per hue; light and dark variants keep 3:1+ icon contrast.
export const TOPIC_TILE_CLASS: Record<string, string> = {
  amber: 'bg-amber-400/15 text-amber-700 dark:text-amber-300',
  emerald: 'bg-emerald-400/15 text-emerald-700 dark:text-emerald-300',
  sky: 'bg-sky-400/15 text-sky-700 dark:text-sky-300',
  cyan: 'bg-cyan-400/15 text-cyan-700 dark:text-cyan-300',
  rose: 'bg-rose-400/15 text-rose-700 dark:text-rose-300',
  teal: 'bg-teal-400/15 text-teal-700 dark:text-teal-300',
  lime: 'bg-lime-400/20 text-lime-700 dark:text-lime-300',
  orange: 'bg-orange-400/15 text-orange-700 dark:text-orange-300',
  violet: 'bg-violet-400/15 text-violet-700 dark:text-violet-300',
  slate: 'bg-surface-3 text-fg-secondary',
};
