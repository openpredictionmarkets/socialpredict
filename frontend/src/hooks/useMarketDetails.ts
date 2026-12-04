import { useCallback, useMemo } from 'react';
import { useParams } from 'react-router';
import { queryOptions, useQuery } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import { useAuth } from '../helpers/AuthContent';
import type {
  Creator,
  Freshness,
  MarketDescriptionAmendment,
  MarketGroupLink,
  MarketTag,
  ProbabilityChange,
  PublicMarket,
} from '../api/types';

const DEFAULT_CREATOR_EMOJI = '👤';

// The normalizers accept the camelCase payload and the PascalCase Go field names older endpoints sent,
// with any field missing or null. Each one checks for an object at runtime before reading it.
type Loose<T> = { [K in keyof T]?: T[K] | null } & { [K in keyof T as Capitalize<K & string>]?: T[K] | null };

export interface NormalizedProbabilityChange {
  probability: number;
  timestamp: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  txId: string | number | null | undefined;
}

export interface NormalizedMarketTag {
  id: number | null;
  slug: string;
  displayName: string;
  description: string;
  colorKey: string;
  sortOrder: number;
  isActive: boolean;
}

export interface NormalizedMarketGroupLink {
  id: number | null;
  questionTitle: string;
  groupType: string;
  lifecycleStatus: string;
  status: string;
  answerLabel: string;
  answerCount: number;
}

export interface NormalizedDescriptionAmendment {
  id: number | null;
  marketId: number | null;
  version: number;
  body: string;
  bodyFormat: string;
  status: string;
  createdBy: string;
  createdAt: string | null;
  approvedBy: string;
  approvedAt: string | null;
  rejectionReason: string;
  submitReason: string;
}

export interface NormalizedFreshness {
  generatedAt: string | null;
  source: string;
  targetFreshnessSeconds: number;
  transactionSafeRead: boolean;
  isStale: boolean;
  staleReason: string;
  markedStaleAt: string | null;
}

export interface NormalizedMarket {
  id: number | null;
  questionTitle: string;
  description: string;
  outcomeType: string;
  resolutionDateTime: string | null;
  creatorUsername: string;
  stewardUsername: string;
  yesLabel: string;
  noLabel: string;
  status: string;
  createdAt: string | null;
  updatedAt: string | null;
  initialProbability: number;
  isResolved: boolean;
  resolutionResult: string | null;
  tags: NormalizedMarketTag[];
  marketGroup: NormalizedMarketGroupLink | null;
}

export interface NormalizedCreator {
  username: string;
  personalEmoji: string;
  displayName?: string | null;
}

export interface NormalizedMarketDetails {
  market: NormalizedMarket;
  creator: NormalizedCreator;
  probabilityChanges: NormalizedProbabilityChange[];
  numUsers: number;
  totalVolume: number;
  marketDust: number;
  lastProbability: number;
  descriptionAmendments: NormalizedDescriptionAmendment[];
  freshness: NormalizedFreshness | null;
}

type RawProbabilityChange = Loose<ProbabilityChange & { createdAt: string; updatedAt: string; txId: string | number }>;
type RawMarketTag = Loose<MarketTag> & { ID?: number | null };
type RawMarketGroupLink = Loose<MarketGroupLink> & { ID?: number | null };
type RawDescriptionAmendment = Loose<MarketDescriptionAmendment> & { ID?: number | null; MarketID?: number | null };
type RawMarket = Loose<PublicMarket & { status: string; updatedAt: string }> & { ID?: number | null };
type RawCreator = Loose<Creator & { displayName: string }>;
type RawMarketDetails = Loose<{
  market: unknown;
  creator: unknown;
  probabilityChanges: unknown;
  numUsers: number;
  totalVolume: number;
  marketDust: number;
  lastProbability: number;
  descriptionAmendments: unknown;
  freshness: unknown;
}>;

const toNumber = (value: unknown, fallback = 0) => {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
};

const normalizeProbabilityChange = (raw: unknown): NormalizedProbabilityChange | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const change = raw as RawProbabilityChange;

  return {
    probability: toNumber(change.probability ?? change.Probability),
    timestamp: change.timestamp ?? change.Timestamp ?? change.createdAt ?? change.CreatedAt ?? null,
    createdAt: change.createdAt ?? change.CreatedAt ?? null,
    updatedAt: change.updatedAt ?? change.UpdatedAt ?? null,
    txId: change.txId ?? change.TxId,
  };
};

const normalizeProbabilityChanges = (raw: unknown): NormalizedProbabilityChange[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map(normalizeProbabilityChange)
    .filter((item): item is NormalizedProbabilityChange => item !== null);
};

const unwrapApiEnvelope = (data: unknown): unknown => {
  const result = (data as { result?: unknown } | null | undefined)?.result;
  return result && typeof result === 'object' ? result : data;
};

const normalizeMarketTag = (raw: unknown): NormalizedMarketTag | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const tag = raw as RawMarketTag;

  return {
    id: tag.id ?? tag.ID ?? null,
    slug: tag.slug ?? tag.Slug ?? '',
    displayName: tag.displayName ?? tag.DisplayName ?? '',
    description: tag.description ?? tag.Description ?? '',
    colorKey: tag.colorKey ?? tag.ColorKey ?? 'slate',
    sortOrder: toNumber(tag.sortOrder ?? tag.SortOrder),
    isActive: tag.isActive ?? tag.IsActive ?? true,
  };
};

const normalizeMarketTags = (raw: unknown): NormalizedMarketTag[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map(normalizeMarketTag)
    .filter((tag): tag is NormalizedMarketTag => tag !== null);
};

const normalizeMarketGroupLink = (value: unknown): NormalizedMarketGroupLink | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw = value as RawMarketGroupLink;

  return {
    id: raw.id ?? raw.ID ?? null,
    questionTitle: raw.questionTitle ?? raw.QuestionTitle ?? '',
    groupType: raw.groupType ?? raw.GroupType ?? '',
    lifecycleStatus: raw.lifecycleStatus ?? raw.LifecycleStatus ?? '',
    status: raw.status ?? raw.Status ?? '',
    answerLabel: raw.answerLabel ?? raw.AnswerLabel ?? '',
    answerCount: toNumber(raw.answerCount ?? raw.AnswerCount),
  };
};

const normalizeDescriptionAmendment = (raw: unknown): NormalizedDescriptionAmendment | null => {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const amendment = raw as RawDescriptionAmendment;

  return {
    id: amendment.id ?? amendment.ID ?? null,
    marketId: amendment.marketId ?? amendment.MarketID ?? null,
    version: toNumber(amendment.version ?? amendment.Version),
    body: amendment.body ?? amendment.Body ?? '',
    bodyFormat: amendment.bodyFormat ?? amendment.BodyFormat ?? 'markdown_lite',
    status: amendment.status ?? amendment.Status ?? '',
    createdBy: amendment.createdBy ?? amendment.CreatedBy ?? '',
    createdAt: amendment.createdAt ?? amendment.CreatedAt ?? null,
    approvedBy: amendment.approvedBy ?? amendment.ApprovedBy ?? '',
    approvedAt: amendment.approvedAt ?? amendment.ApprovedAt ?? null,
    rejectionReason: amendment.rejectionReason ?? amendment.RejectionReason ?? '',
    submitReason: amendment.submitReason ?? amendment.SubmitReason ?? '',
  };
};

const normalizeDescriptionAmendments = (raw: unknown): NormalizedDescriptionAmendment[] => {
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw
    .map(normalizeDescriptionAmendment)
    .filter((amendment): amendment is NormalizedDescriptionAmendment => amendment !== null);
};

const normalizeFreshness = (value: unknown): NormalizedFreshness | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw = value as Loose<Freshness>;

  return {
    generatedAt: raw.generatedAt ?? raw.GeneratedAt ?? null,
    source: raw.source ?? raw.Source ?? '',
    targetFreshnessSeconds: toNumber(raw.targetFreshnessSeconds ?? raw.TargetFreshnessSeconds),
    transactionSafeRead: raw.transactionSafeRead ?? raw.TransactionSafeRead ?? false,
    isStale: raw.isStale ?? raw.IsStale ?? false,
    staleReason: raw.staleReason ?? raw.StaleReason ?? '',
    markedStaleAt: raw.markedStaleAt ?? raw.MarkedStaleAt ?? null,
  };
};

const normalizeMarket = (raw: unknown): NormalizedMarket => {
  if (!raw || typeof raw !== 'object') {
    return {
      id: null,
      questionTitle: 'Untitled market',
      description: '',
      outcomeType: '',
      resolutionDateTime: null,
      creatorUsername: 'unknown',
      stewardUsername: '',
      yesLabel: '',
      noLabel: '',
      status: '',
      createdAt: null,
      updatedAt: null,
      initialProbability: 0,
      isResolved: false,
      resolutionResult: null,
      tags: [],
      marketGroup: null,
    };
  }
  const market = raw as RawMarket;

  return {
    id: market.id ?? market.ID ?? null,
    questionTitle: market.questionTitle ?? market.QuestionTitle ?? 'Untitled market',
    description: market.description ?? market.Description ?? '',
    outcomeType: market.outcomeType ?? market.OutcomeType ?? '',
    resolutionDateTime: market.resolutionDateTime ?? market.ResolutionDateTime ?? null,
    creatorUsername: market.creatorUsername ?? market.CreatorUsername ?? 'unknown',
    stewardUsername: market.stewardUsername ?? market.StewardUsername ?? '',
    yesLabel: market.yesLabel ?? market.YesLabel ?? '',
    noLabel: market.noLabel ?? market.NoLabel ?? '',
    status: market.status ?? market.Status ?? '',
    createdAt: market.createdAt ?? market.CreatedAt ?? null,
    updatedAt: market.updatedAt ?? market.UpdatedAt ?? null,
    initialProbability: toNumber(market.initialProbability ?? market.InitialProbability),
    isResolved: market.isResolved ?? market.IsResolved ?? false,
    resolutionResult: market.resolutionResult ?? market.ResolutionResult ?? null,
    tags: normalizeMarketTags(market.tags ?? market.Tags),
    marketGroup: normalizeMarketGroupLink(market.marketGroup ?? market.MarketGroup),
  };
};

const normalizeCreator = (raw: unknown, fallbackUsername: string | null | undefined): NormalizedCreator => {
  if (!raw || typeof raw !== 'object') {
    return {
      username: fallbackUsername ?? 'unknown',
      personalEmoji: DEFAULT_CREATOR_EMOJI,
    };
  }
  const creator = raw as RawCreator;

  return {
    username: creator.username ?? creator.Username ?? fallbackUsername ?? 'unknown',
    personalEmoji: creator.personalEmoji ?? creator.PersonalEmoji ?? DEFAULT_CREATOR_EMOJI,
    displayName: creator.displayName ?? creator.DisplayName,
  };
};

const normalizeMarketDetails = (value: unknown): NormalizedMarketDetails | null => {
  if (!value || typeof value !== 'object') {
    return null;
  }
  const raw = value as RawMarketDetails;

  const normalizedMarket = normalizeMarket(raw.market ?? raw.Market);
  const normalizedCreator = normalizeCreator(raw.creator ?? raw.Creator, normalizedMarket.creatorUsername);

  return {
    market: normalizedMarket,
    creator: normalizedCreator,
    probabilityChanges: normalizeProbabilityChanges(raw.probabilityChanges ?? raw.ProbabilityChanges),
    numUsers: toNumber(raw.numUsers ?? raw.NumUsers),
    totalVolume: toNumber(raw.totalVolume ?? raw.TotalVolume),
    marketDust: toNumber(raw.marketDust ?? raw.MarketDust),
    lastProbability: toNumber(raw.lastProbability ?? raw.LastProbability),
    descriptionAmendments: normalizeDescriptionAmendments(raw.descriptionAmendments ?? raw.DescriptionAmendments),
    freshness: normalizeFreshness(raw.freshness ?? raw.Freshness),
  };
};

const calculateCurrentProbability = (details: NormalizedMarketDetails | null) => {
  if (!details) return 0;

  const changes = Array.isArray(details.probabilityChanges)
    ? details.probabilityChanges
    : [];

  if (changes.length > 0) {
    const last = changes[changes.length - 1];
    const probability = toNumber(last.probability, details.lastProbability);
    return parseFloat(probability.toFixed(2));
  }

  const baseProbability = toNumber(
    details.lastProbability ?? details.market?.initialProbability,
  );

  return parseFloat(baseProbability.toFixed(2));
};

export const mergeMarketDetailsWithSummary = (
  details: NormalizedMarketDetails | null,
  summary: NormalizedMarketDetails | null,
): NormalizedMarketDetails | null => {
  if (!details || !summary || summary.freshness?.isStale === true) {
    return details;
  }

  return {
    ...details,
    probabilityChanges: summary.probabilityChanges.length > 0
      ? summary.probabilityChanges
      : details.probabilityChanges,
    numUsers: summary.numUsers,
    totalVolume: summary.totalVolume,
    marketDust: summary.marketDust,
    freshness: summary.freshness,
  };
};

// Details plus the read-model summary, merged; the summary is optional and never fails the page.
export const fetchMarketDetails = async (marketId: string | number, signal?: AbortSignal) => {
  const [data, summary] = await Promise.all([
    getJson(`/v0/markets/${marketId}`, { signal, fallbackMessage: 'Failed to fetch market data' }),
    getJson(`/v0/read/markets/${marketId}/summary`, { signal }).catch(() => null),
  ]);
  const normalized = normalizeMarketDetails(unwrapApiEnvelope(data));
  return summary ? mergeMarketDetailsWithSummary(normalized, normalizeMarketDetails(unwrapApiEnvelope(summary))) : normalized;
};

export const marketDetailsQuery = (marketId: string) => queryOptions({
  queryKey: queryKeys.marketDetails(marketId),
  queryFn: ({ signal }) => fetchMarketDetails(marketId, signal),
  enabled: Boolean(marketId),
});

export const useMarketDetails = () => {
  // Only mounted on /markets/:marketId, so the param is always present (v7 types it string | undefined).
  const { marketId } = useParams() as { marketId: string };
  const { token } = useAuth();
  const query = useQuery(marketDetailsQuery(marketId));
  const details = query.data ?? null;
  const currentProbability = useMemo(() => calculateCurrentProbability(details), [details]);
  const { refetch } = query;
  const refetchData = useCallback(() => {
    refetch();
  }, [refetch]);

  return { details, isLoggedIn: Boolean(token), token, refetchData, currentProbability };
};
