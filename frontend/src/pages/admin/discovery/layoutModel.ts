import { getJson } from '../../../api/queryFetch';
import { queryKeys } from '../../../api/queryKeys';
import type { QueryFunctionContext } from '@tanstack/react-query';
import type { DiscoveryLayout, DiscoveryPin } from '../../../api/types';

export type ModeKey = 'top' | 'secondary';

export interface LayoutMode {
  slug: string;
  label: string;
  route: string;
  purpose: string;
  pageType: string;
  fixedBlocks: string[];
}

// A pin being edited: a new market pin holds an empty marketId until a market is picked.
export type EditorPin = Omit<DiscoveryPin, 'marketId'> & { marketId?: number | string };
export type PageState = Omit<DiscoveryLayout, 'pins' | 'updatedAt'> & { pins: EditorPin[] };

export interface IndexedPin {
  pin: EditorPin;
  index: number;
}

export interface TagOption {
  slug: string;
  displayName?: string;
  isActive?: boolean;
}

export const layoutModes: Record<ModeKey, LayoutMode> = {
  top: {
    slug: 'markets',
    label: 'Market page layout (TOP)',
    route: '/markets',
    purpose: 'Search-first discovery page for all public markets.',
    pageType: 'top',
    fixedBlocks: [
      'Search bar',
      'Status tabs: Active, Closed, Resolved, All',
      'Recommendation fallback',
    ],
  },
  secondary: {
    slug: 'topic-template',
    label: 'Topic page pins (SECONDARY)',
    route: '/markets/topic/:slug',
    purpose: 'Tag-scoped market discovery page with independent per-topic market pins.',
    pageType: 'secondary',
    fixedBlocks: [
      'Topic title and description',
      'Search bar filtered by topic tag',
      'Status tabs: Active, Closed, Resolved, All',
    ],
  },
};

export const persistedTables = [
  'market_discovery_pages',
  'market_discovery_pins',
];

const defaultPageState: PageState = {
  slug: 'markets',
  title: 'Markets',
  description: 'Browse and search prediction markets.',
  pageType: 'top',
  primaryTagSlug: '',
  searchScope: 'all',
  featuredTopicsEnabled: false,
  featuredMarketsEnabled: false,
  defaultRecommendationLimit: 20,
  curatedRecommendationLimit: 5,
  recommendationLimit: 20,
  version: 0,
  pins: [],
};

const sortBySortOrder = <T extends { sortOrder?: number }>(items: T[] = []) => [...items].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0));

export const normalizePage = (page: Partial<DiscoveryLayout> = {}, modeKey: ModeKey = 'top'): PageState => {
  const mode = layoutModes[modeKey];
  const hasCuratedBlocks = !!(page.featuredTopicsEnabled || page.featuredMarketsEnabled);
  const defaultRecommendationLimit = Number(page.defaultRecommendationLimit || 20);
  const curatedRecommendationLimit = Number(page.curatedRecommendationLimit || 5);

  return {
    ...defaultPageState,
    slug: page.slug || mode.slug,
    title: page.title || (modeKey === 'secondary' ? 'Topic Markets' : 'Markets'),
    description: page.description || (modeKey === 'secondary' ? 'Browse and search markets in this topic.' : 'Browse and search prediction markets.'),
    pageType: page.pageType || mode.pageType,
    primaryTagSlug: page.primaryTagSlug || '',
    searchScope: modeKey === 'secondary' ? 'tag' : 'all',
    featuredTopicsEnabled: !!page.featuredTopicsEnabled,
    featuredMarketsEnabled: !!page.featuredMarketsEnabled,
    defaultRecommendationLimit,
    curatedRecommendationLimit,
    recommendationLimit: hasCuratedBlocks ? curatedRecommendationLimit : defaultRecommendationLimit,
    version: Number(page.version || 0),
    pins: sortBySortOrder(page.pins || []),
  };
};

export const nextSortOrder = (items: Array<{ sortOrder?: number }> = []) => items.reduce((max, item) => Math.max(max, Number(item.sortOrder || 0)), 0) + 1;

export const tagOptionLabel = (tag: TagOption) => `${tag.displayName || tag.slug} (${tag.slug})`;

export const tagOptionsWithCurrent = (tags: TagOption[], currentSlug: string | undefined): TagOption[] => {
  const normalizedCurrent = String(currentSlug || '').trim();
  if (!normalizedCurrent || tags.some((tag) => tag.slug === normalizedCurrent)) {
    return tags;
  }

  return [
    ...tags,
    {
      slug: normalizedCurrent,
      displayName: `Saved slug: ${normalizedCurrent}`,
      isActive: false,
    },
  ];
};

export const editorPageQuery = (slug: string) => ({
  queryKey: queryKeys.admin('editor', 'market-discovery', slug),
  queryFn: ({ signal }: QueryFunctionContext) => getJson<DiscoveryLayout>(`/v0/content/market-discovery/${slug}`, { signal, fallbackMessage: 'Failed to load market discovery layout.' }),
  staleTime: 0,
  gcTime: 0,
});

export const secondaryState = (page: Partial<DiscoveryLayout> | undefined, slug: string): PageState => ({
  ...normalizePage(page, 'secondary'),
  slug,
  primaryTagSlug: slug,
  searchScope: 'tag',
  featuredTopicsEnabled: false,
  featuredMarketsEnabled: true,
});
