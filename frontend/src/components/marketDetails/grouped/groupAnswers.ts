import type {
  Market,
  MarketDescriptionAmendment,
  MarketGroupAnswer,
  MarketGroupDetails,
  MarketTag,
} from '../../../api/types';
import type { ChartAnswer } from '../../charts/GroupedMarketChart';
import type { MarketOverview } from '../../../api/types';

export type Side = 'YES' | 'NO';

// The backend sends camelCase keys, no answer summary and no initialProbability on answer markets;
// the PascalCase, summary and initialProbability reads below are fallbacks it never takes.
type LooseAmendment = MarketDescriptionAmendment & { ApprovedAt?: string; Body?: string; CreatedBy?: string };
type RawAnswer = Omit<MarketGroupAnswer, 'market'> & {
  market?: Omit<MarketOverview, 'market'> & { market: Market & { initialProbability?: number } };
  DescriptionAmendments?: LooseAmendment[];
  summary?: NonNullable<ChartAnswer['summary']> & { numUsers?: number; totalVolume?: number; marketDust?: number };
};
export type GroupDetailsBody = Omit<MarketGroupDetails, 'answers'> & { answers: RawAnswer[] };
export type GroupAnswer = ReturnType<typeof selectGroup>['answers'][number];

export const toNumber = (value: unknown, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const answerLabelFor = (answer: GroupAnswer | null | undefined) => answer?.answerLabel || `Answer ${Number(answer?.displayOrder || 0) + 1}`;

const childDescriptionAmendments = (answer: RawAnswer | null | undefined): LooseAmendment[] => {
  const amendments = answer?.descriptionAmendments || answer?.DescriptionAmendments || [];
  return Array.isArray(amendments) ? amendments : [];
};

export const uniqueTagsBySlug = (answers: GroupAnswer[] = []) => {
  const seen = new Set<string | number>();
  const tags: MarketTag[] = [];
  answers.forEach((answer) => {
    (answer?.market?.market?.tags || []).forEach((tag) => {
      const key = tag?.slug || tag?.id || tag?.displayName;
      if (!key || seen.has(key)) return;
      seen.add(key);
      tags.push(tag);
    });
  });
  return tags;
};

// The same amendment is stored once per answer; collapse them back into one entry.
export const uniqueGroupedAmendments = (answers: GroupAnswer[] = []) => {
  const grouped = new Map<string, { id: string; body: string; createdBy: string; approvedAt: string }>();
  answers.forEach((answer) => {
    (answer.descriptionAmendments || []).forEach((amendment) => {
      const approvedAt = amendment.approvedAt || amendment.ApprovedAt || '';
      const approvedDate = approvedAt ? new Date(approvedAt) : null;
      const approvedKey = approvedDate && !Number.isNaN(approvedDate.getTime()) ? String(Math.floor(approvedDate.getTime() / 1000)) : String(approvedAt || '');
      const body = String(amendment.body || amendment.Body || '').trim();
      const createdBy = String(amendment.createdBy || amendment.CreatedBy || '').trim();
      const key = [body, createdBy, approvedKey].join('|');
      if (!key.replace(/\|/g, '').trim() || grouped.has(key)) return;
      grouped.set(key, { id: key, body, createdBy, approvedAt });
    });
  });
  return [...grouped.values()];
};

// Logged-out visitors still see which answers are open; the trade action asks them to log in.
export const isOpenForTrading = (market: Partial<Market> | null | undefined) => {
  if (market?.isResolved) return false;
  const lifecycle = String(market?.lifecycleStatus || '').toLowerCase();
  const status = String(market?.status || '').toLowerCase();
  if (lifecycle && lifecycle !== 'published') return false;
  if (status && status !== 'active') return false;
  const closeDate = market?.resolutionDateTime ? new Date(market.resolutionDateTime) : null;
  return Boolean(closeDate && !Number.isNaN(closeDate.getTime()) && closeDate > new Date());
};

export const EMPTY_ANSWERS: GroupAnswer[] = [];

// Stable, so TanStack memoises the result and `answers` keeps its identity between renders.
export const selectGroup = (data: GroupDetailsBody) => ({
  ...data,
  answers: [...(data?.answers || [])]
    .sort((a, b) => Number(a.displayOrder || 0) - Number(b.displayOrder || 0))
    .map((answer) => ({ ...answer, descriptionAmendments: childDescriptionAmendments(answer) })),
});
