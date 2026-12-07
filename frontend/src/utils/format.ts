const MINUS = '−';

const integerFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const compactFormat = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

type DateInput = Date | string | number;

const toFinite = (value: unknown): number | null => {
  const n = typeof value === 'string' ? Number(value) : value;
  // Number.isFinite is true only for numbers.
  return Number.isFinite(n) ? n as number : null;
};

export const formatNumber = (value: unknown, { compact = false, signed = false } = {}) => {
  const n = toFinite(value);
  if (n === null) return '—';
  const body = (compact && Math.abs(n) >= 10000 ? compactFormat : integerFormat).format(Math.abs(n));
  if (n < 0) return `${MINUS}${body}`;
  if (signed && n > 0) return `+${body}`;
  return body;
};

// Probability in 0..1 → "63%". Open markets never claim certainty.
export const formatProbability = (value: unknown, { open = true } = {}) => {
  const n = toFinite(value);
  if (n === null) return '—';
  const pct = n * 100;
  if (open && pct > 0 && pct < 1) return '<1%';
  if (open && pct < 100 && pct > 99) return '>99%';
  return `${Math.round(pct)}%`;
};

export const probabilityPoints = (from: unknown, to: unknown) => {
  const a = toFinite(from);
  const b = toFinite(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) * 100);
};

const RELATIVE_UNITS: Array<[string, number]> = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
];

const SHORT_UNIT: Record<string, string> = { year: 'y', month: 'mo', week: 'w', day: 'd', hour: 'h', minute: 'm' };

// "in 3d" / "2h ago"
export const formatRelative = (date: DateInput, now = new Date()) => {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  const diff = (d.getTime() - now.getTime()) / 1000;
  const abs = Math.abs(diff);
  for (const [unit, secs] of RELATIVE_UNITS) {
    if (abs >= secs) {
      const v = Math.floor(abs / secs);
      return diff > 0 ? `in ${v}${SHORT_UNIT[unit]}` : `${v}${SHORT_UNIT[unit]} ago`;
    }
  }
  return diff > 0 ? 'in <1m' : 'just now';
};

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const dateTimeFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const formatDate = (date: DateInput) => {
  const d = date instanceof Date ? date : new Date(date);
  return Number.isNaN(d.getTime()) ? '—' : dateFormat.format(d);
};

export const formatDateTime = (date: DateInput) => {
  const d = date instanceof Date ? date : new Date(date);
  return Number.isNaN(d.getTime()) ? '—' : dateTimeFormat.format(d);
};
