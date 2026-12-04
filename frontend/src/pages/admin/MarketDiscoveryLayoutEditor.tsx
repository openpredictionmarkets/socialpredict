import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authenticatedApiRequest } from '../../api/httpClient';
import { getJson } from '../../api/queryFetch';
import { queryKeys } from '../../api/queryKeys';
import { getMarketDetails, searchMarkets } from '../../api/marketsApi';
import { listAdminMarketTags } from '../../api/marketTagsApi';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import type { ReactNode } from 'react';
import type { QueryFunctionContext } from '@tanstack/react-query';
import type { AdminMarketTag, DiscoveryLayout, DiscoveryPin, MarketDetails, MarketOverview } from '../../api/types';

type ModeKey = 'top' | 'secondary';

interface LayoutMode {
  slug: string;
  label: string;
  route: string;
  purpose: string;
  pageType: string;
  fixedBlocks: string[];
}

// A pin being edited: a new market pin holds an empty marketId until a market is picked.
type EditorPin = Omit<DiscoveryPin, 'marketId'> & { marketId?: number | string };
type PageState = Omit<DiscoveryLayout, 'pins' | 'updatedAt'> & { pins: EditorPin[] };

interface TagOption {
  slug: string;
  displayName?: string;
  isActive?: boolean;
}

// A search row; the top-level id and title are read as fallbacks, though search rows don't send them.
type PinOverview = MarketOverview & { questionTitle?: string; id?: number; marketId?: number };

interface ToggleCardProps {
  title: ReactNode;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const layoutModes: Record<ModeKey, LayoutMode> = {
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

const persistedTables = [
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

const normalizePage = (page: Partial<DiscoveryLayout> = {}, modeKey: ModeKey = 'top'): PageState => {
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

const nextSortOrder = (items: Array<{ sortOrder?: number }> = []) => items.reduce((max, item) => Math.max(max, Number(item.sortOrder || 0)), 0) + 1;

const ToggleCard = ({ title, description, checked, onChange }: ToggleCardProps) => (
  <label className={`flex cursor-pointer items-start gap-3 rounded-md border p-4 transition-colors duration-fast ${
    checked
      ? 'border-fg bg-surface-2'
      : 'border-border-subtle bg-surface-1 hover:border-border-strong'
  }`}>
    <input
      type="checkbox"
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
      className='mt-0.5 h-4 w-4 shrink-0 accent-accent'
    />
    <span>
      <span className="block font-semibold text-fg">{title}</span>
      <span className='mt-1 block text-body-sm text-fg-secondary'>{description}</span>
    </span>
  </label>
);

const Pill = ({ children }: { children?: ReactNode }) => (
  <span className='inline-flex max-w-full items-center rounded-sm bg-surface-3 px-2 py-0.5 font-mono text-caption text-fg-secondary wrap-anywhere'>
    {children}
  </span>
);

const Field = ({ label, children, className = '' }: { label: ReactNode; children?: ReactNode; className?: string }) => (
  <label className={`grid min-w-0 gap-1.5 text-body-sm font-medium text-fg ${className}`}>
    {label}
    {children}
  </label>
);

const textInputClass = 'input min-w-0 font-normal';

const tagOptionLabel = (tag: TagOption) => `${tag.displayName || tag.slug} (${tag.slug})`;

const tagOptionsWithCurrent = (tags: TagOption[], currentSlug: string | undefined): TagOption[] => {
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

const marketOverviewTitle = (overview: PinOverview) => (
  overview?.market?.marketGroup?.questionTitle
  || overview?.market?.questionTitle
  || overview?.questionTitle
  || `Market #${overview?.market?.id || overview?.id || 'unknown'}`
);

const marketOverviewId = (overview: PinOverview) => overview?.market?.id || overview?.id || overview?.marketId || 0;

const marketOverviewGroup = (overview: PinOverview) => overview?.market?.marketGroup || null;

const marketOverviewDescriptor = (overview: PinOverview) => {
  const group = marketOverviewGroup(overview);
  const id = marketOverviewId(overview);
  if (group?.id) {
    const answerCount = Number(group.answerCount || 0);
    return `Grouped market #${group.id}${answerCount > 0 ? ` · ${answerCount} answers` : ''}`;
  }
  return `Active market #${id}`;
};

const uniqueMarketPinResults = (overviews: PinOverview[] = []) => {
  const seen = new Set<string>();
  const results: PinOverview[] = [];
  overviews.forEach((overview) => {
    const group = marketOverviewGroup(overview);
    const id = marketOverviewId(overview);
    const key = group?.id ? `group:${group.id}` : `market:${id}`;
    if (!id || seen.has(key)) {
      return;
    }
    seen.add(key);
    results.push(overview);
  });
  return results;
};

const marketDetailsSelectedTitle = (details: MarketDetails, marketId: number) => (
  details?.market?.marketGroup?.questionTitle
  || details?.market?.questionTitle
  || `Market #${marketId}`
);

const marketDetailsSelectedDescriptor = (details: MarketDetails, marketId: number) => {
  const group = details?.market?.marketGroup;
  if (group?.id) {
    const answerCount = Number(group.answerCount || 0);
    return `Grouped market #${group.id}${answerCount > 0 ? ` · ${answerCount} answers` : ''}`;
  }
  return `Market #${marketId}`;
};

const MarketPinSearch = ({ pin, onSelect, tagSlug = '' }: { pin: EditorPin; onSelect: (marketId: number) => void; tagSlug?: string }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PinOverview[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [selectedTitle, setSelectedTitle] = useState('');
  const [selectedDescriptor, setSelectedDescriptor] = useState('');
  const [loadingSelectedTitle, setLoadingSelectedTitle] = useState(false);

  useEffect(() => {
    const marketId = Number(pin.marketId);
    if (!marketId) {
      setSelectedTitle('');
      setSelectedDescriptor('');
      setLoadingSelectedTitle(false);
      return undefined;
    }

    let ignore = false;
    setLoadingSelectedTitle(true);
    getMarketDetails(marketId)
      .then((details) => {
        if (!ignore) {
          setSelectedTitle(marketDetailsSelectedTitle(details, marketId));
          setSelectedDescriptor(marketDetailsSelectedDescriptor(details, marketId));
        }
      })
      .catch(() => {
        if (!ignore) {
          setSelectedTitle(`Market #${marketId}`);
          setSelectedDescriptor(`Market #${marketId}`);
        }
      })
      .finally(() => {
        if (!ignore) {
          setLoadingSelectedTitle(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [pin.marketId]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError('');
      return undefined;
    }

    let ignore = false;
    const timeoutId = setTimeout(async () => {
      setSearching(true);
      setSearchError('');
      try {
        const response = await searchMarkets(trimmed, 'active', 24, tagSlug ? { tagSlug } : {});
        if (!ignore) {
          setResults(uniqueMarketPinResults(response.primaryResults || []).slice(0, 8));
        }
      } catch (err) {
        if (!ignore) {
          setSearchError((err as Error).message || 'Unable to search active markets.');
          setResults([]);
        }
      } finally {
        if (!ignore) {
          setSearching(false);
        }
      }
    }, 250);

    return () => {
      ignore = true;
      clearTimeout(timeoutId);
    };
  }, [query, tagSlug]);

  return (
    <div className="grid gap-3">
      <div className='rounded-md bg-surface-2 p-3'>
        <div className='text-caption text-fg-muted'>Selected market</div>
        {Number(pin.marketId) > 0 ? (
          <>
            <div className="mt-1 text-body-sm font-semibold text-fg wrap-anywhere">
              {loadingSelectedTitle ? 'Loading selected market...' : selectedTitle || `Market #${pin.marketId}`}
            </div>
            <div className="mt-1 text-caption text-fg-muted">{selectedDescriptor || `Market #${pin.marketId}`}</div>
          </>
        ) : (
          <div className="mt-1 text-body-sm text-fg-secondary">No market selected yet.</div>
        )}
      </div>
      <Field label="Search active markets">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={tagSlug ? `Search active ${tagSlug} markets...` : 'Type at least 2 characters...'}
          className={textInputClass}
        />
      </Field>
      {searching && <p className="text-caption text-fg-muted">Searching active markets...</p>}
      {searchError && <p className="field-error">{searchError}</p>}
      {results.length > 0 && (
        <div className="grid gap-2">
          {results.map((overview) => {
            const id = marketOverviewId(overview);
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSelectedTitle(marketOverviewTitle(overview));
                  setSelectedDescriptor(marketOverviewDescriptor(overview));
                  onSelect(id);
                  setQuery('');
                  setResults([]);
                }}
                aria-pressed={Number(pin.marketId) === Number(id)}
                className={`rounded-md border px-3 py-2 text-left text-body-sm transition-colors duration-fast ${
                  Number(pin.marketId) === Number(id)
                    ? 'border-fg bg-surface-2 text-fg'
                    : 'border-border-subtle bg-surface-1 text-fg-secondary hover:border-border-strong hover:text-fg'
                }`}
              >
                <span className="block font-semibold wrap-anywhere">{marketOverviewTitle(overview)}</span>
                <span className="mt-1 block text-caption text-fg-muted">{marketOverviewDescriptor(overview)}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const LayoutPreview = ({ mode, state }: { mode: LayoutMode; state: PageState }) => {
  const hasCuratedBlocks = state.featuredTopicsEnabled || state.featuredMarketsEnabled;
  const recommendationLimit = hasCuratedBlocks
    ? state.curatedRecommendationLimit
    : state.defaultRecommendationLimit;

  return (
    <div className="panel panel-pad min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-caption text-fg-muted">Preview contract</p>
          <h4 className="mt-1 text-title-sm font-semibold text-fg wrap-anywhere">{state.title}</h4>
          {state.description && <p className="mt-1 text-body-sm text-fg-secondary">{state.description}</p>}
        </div>
        <Pill>{mode.route}</Pill>
      </div>

      <div className="mt-5 space-y-3">
        <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
          <div className="text-body-sm font-semibold text-fg">1. Search first</div>
          <div className="mt-1 text-caption text-fg-muted">
            {state.searchScope === 'tag' ? 'Search defaults to the page tag.' : 'Search defaults to all public markets.'}
          </div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
          <div className="text-body-sm font-semibold text-fg">2. Recommendations</div>
          <div className="mt-1 text-caption text-fg-muted">
            Show {recommendationLimit} fallback markets when CMS content is {hasCuratedBlocks ? 'present' : 'empty'}.
          </div>
        </div>
        {state.featuredTopicsEnabled && (
          <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
            <div className="text-body-sm font-semibold text-fg">Topic pins</div>
            <div className="mt-1 text-caption text-fg-muted">{state.pins.filter((pin) => pin.pinType === 'discovery_page').length} page pins configured.</div>
          </div>
        )}
        {state.featuredMarketsEnabled && (
          <div className="rounded-xl border border-border-subtle bg-surface-2 p-4">
            <div className="text-body-sm font-semibold text-fg">Market pins</div>
            <div className="mt-1 text-caption text-fg-muted">{state.pins.filter((pin) => pin.pinType === 'market').length} market pins configured.</div>
          </div>
        )}
      </div>
    </div>
  );
};

const NO_TAGS: AdminMarketTag[] = [];

const editorPageQuery = (slug: string) => ({
  queryKey: queryKeys.admin('editor', 'market-discovery', slug),
  queryFn: ({ signal }: QueryFunctionContext) => getJson<DiscoveryLayout>(`/v0/content/market-discovery/${slug}`, { signal, fallbackMessage: 'Failed to load market discovery layout.' }),
  staleTime: 0,
  gcTime: 0,
});

const secondaryState = (page: Partial<DiscoveryLayout> | undefined, slug: string): PageState => ({
  ...normalizePage(page, 'secondary'),
  slug,
  primaryTagSlug: slug,
  searchScope: 'tag',
  featuredTopicsEnabled: false,
  featuredMarketsEnabled: true,
});

function MarketDiscoveryLayoutEditor() {
  const [selectedMode, setSelectedMode] = useState<ModeKey>('top');
  const [pickedSecondarySlug, setSelectedSecondarySlug] = useState('');
  const [activeEditorTab, setActiveEditorTab] = useState('layout');
  const [layoutState, setLayoutState] = useState<Record<ModeKey, PageState>>({
    top: normalizePage({}, 'top'),
    secondary: normalizePage({}, 'secondary'),
  });
  const [saving, setSaving] = useState(false);
  const [savingPins, setSavingPins] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const queryClient = useQueryClient();

  const tagsQuery = useQuery({
    queryKey: queryKeys.admin('market-tags', 'active'),
    queryFn: () => listAdminMarketTags({ includeInactive: false }),
    staleTime: 0,
  });
  const activeTags = tagsQuery.data?.tags ?? NO_TAGS;
  const selectedSecondarySlug = pickedSecondarySlug || activeTags[0]?.slug || '';

  // Each saved layout is loaded fresh and copied into the editable state once per page, so refetches never overwrite edits.
  const topQuery = useQuery(editorPageQuery('markets'));
  const secondaryQuery = useQuery({ ...editorPageQuery(selectedSecondarySlug), enabled: Boolean(selectedSecondarySlug) });
  const loading = topQuery.isPending;
  const loadingSecondary = secondaryQuery.isLoading;
  const [seeded, setSeeded] = useState({ top: false, secondary: '', tagsError: false });
  if (!seeded.top && (topQuery.data || topQuery.isError)) {
    setSeeded((current) => ({ ...current, top: true }));
    if (topQuery.data) setLayoutState((current) => ({ ...current, top: normalizePage(topQuery.data, 'top') }));
    else setError(topQuery.error!.message || 'Unable to load market discovery layouts.'); // isError holds here
  }
  if (selectedSecondarySlug && seeded.secondary !== selectedSecondarySlug && (secondaryQuery.data || secondaryQuery.isError)) {
    setSeeded((current) => ({ ...current, secondary: selectedSecondarySlug }));
    if (secondaryQuery.data) {
      setLayoutState((current) => ({ ...current, secondary: secondaryState(secondaryQuery.data, selectedSecondarySlug) }));
    } else {
      setError(secondaryQuery.error!.message || 'Unable to load topic page layout.'); // isError holds here
    }
  }
  if (!seeded.tagsError && tagsQuery.isError) {
    setSeeded((current) => ({ ...current, tagsError: true }));
    setError(tagsQuery.error.message || 'Unable to load active market tags.');
  }

  // The public pages cache layouts and the pinned markets that ride on feed pages.
  const afterSave = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.discoveryLayout(selectedPageSlug) });
    queryClient.invalidateQueries({ queryKey: queryKeys.feeds() });
  };

  const mode = layoutModes[selectedMode];
  const state = layoutState[selectedMode];
  const selectedSecondaryTag = activeTags.find((tag) => tag.slug === selectedSecondarySlug);
  const selectedPageSlug = selectedMode === 'secondary' ? selectedSecondarySlug : mode.slug;
  const selectedPageLabel = selectedMode === 'secondary' && selectedSecondarySlug
    ? `${mode.label}: ${tagOptionLabel(selectedSecondaryTag || { slug: selectedSecondarySlug })}`
    : mode.label;
  const selectedRoute = selectedMode === 'secondary' && selectedSecondarySlug
    ? `/markets/topic/${selectedSecondarySlug}`
    : mode.route;
  const canEditSelectedPage = selectedMode !== 'secondary' || !!selectedSecondarySlug;
  const topicPins = state.pins
    .map((pin, index) => ({ pin, index }))
    .filter(({ pin }) => pin.pinType === 'discovery_page');
  const marketPins = state.pins
    .map((pin, index) => ({ pin, index }))
    .filter(({ pin }) => pin.pinType === 'market');
  const activeTagOptions = useMemo(() => (
    [...activeTags].sort((left, right) => (
      (left.displayName || left.slug).localeCompare(right.displayName || right.slug)
    ))
  ), [activeTags]);
  const firstActiveTagSlug = activeTagOptions[0]?.slug || '';
  const editorTabs = useMemo(() => {
    const layoutTab = {
      key: 'layout',
      label: selectedMode === 'secondary' ? 'Topic page pins (SECONDARY)' : 'Market page layout (TOP)',
    };
    if (selectedMode === 'secondary') {
      return [
        layoutTab,
        { key: 'marketPins', label: 'Market pins' },
        { key: 'preview', label: 'Preview' },
      ];
    }
    return [
      layoutTab,
      { key: 'topicPins', label: 'Topic pins' },
      { key: 'marketPins', label: 'Market pins' },
      { key: 'preview', label: 'Preview' },
    ];
  }, [selectedMode]);

  useEffect(() => {
    if (!editorTabs.some((tab) => tab.key === activeEditorTab)) {
      setActiveEditorTab(editorTabs[0]?.key || 'layout');
    }
  }, [activeEditorTab, editorTabs]);

  const replaceSelectedState = (saved: DiscoveryLayout) => {
    setLayoutState((current) => ({
      ...current,
      [selectedMode]: selectedMode === 'secondary' ? secondaryState(saved, selectedSecondarySlug) : normalizePage(saved, selectedMode),
    }));
  };

  const updateState = (updates: Partial<PageState>) => {
    setLayoutState((current) => ({
      ...current,
      [selectedMode]: {
        ...current[selectedMode],
        ...updates,
      },
    }));
  };

  const updatePin = (index: number, updates: Partial<EditorPin>) => {
    updateState({
      pins: state.pins.map((pin, currentIndex) => (
        currentIndex === index ? { ...pin, ...updates } : pin
      )),
    });
  };

  const selectedBlocks = useMemo(() => [
    ...mode.fixedBlocks,
    ...(state.featuredTopicsEnabled ? ['Topic Pins'] : []),
    ...(state.featuredMarketsEnabled ? ['Market Pins'] : []),
  ], [mode, state]);

  const saveLayout = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const saved = await authenticatedApiRequest<DiscoveryLayout>(`/v0/admin/content/market-discovery/${selectedPageSlug}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...state,
          pageType: mode.pageType,
          primaryTagSlug: selectedMode === 'secondary' ? selectedSecondarySlug : state.primaryTagSlug,
          searchScope: selectedMode === 'secondary' ? 'tag' : 'all',
          featuredTopicsEnabled: selectedMode === 'secondary' ? false : state.featuredTopicsEnabled,
          featuredMarketsEnabled: selectedMode === 'secondary' ? true : state.featuredMarketsEnabled,
        }),
        fallbackMessage: 'Failed to save market discovery layout.',
      });
      replaceSelectedState(saved);
      afterSave();
      setMessage(`${selectedPageLabel} saved.`);
    } catch (err) {
      setError((err as Error).message || 'Unable to save market discovery layout.');
    } finally {
      setSaving(false);
    }
  };

  const savePins = async () => {
    setSavingPins(true);
    setMessage('');
    setError('');
    try {
      const pins = selectedMode === 'secondary'
        ? state.pins.filter((pin) => pin.pinType === 'market')
        : state.pins;
      const saved = await authenticatedApiRequest<DiscoveryLayout>(`/v0/admin/content/market-discovery/${selectedPageSlug}/pins`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pins }),
        fallbackMessage: 'Failed to save discovery pins.',
      });
      replaceSelectedState(saved);
      afterSave();
      setMessage(`${selectedPageLabel} pins saved.`);
    } catch (err) {
      setError((err as Error).message || 'Unable to save discovery pins.');
    } finally {
      setSavingPins(false);
    }
  };

  const addPin = (pinType: string) => {
    updateState({
      pins: [
        ...state.pins,
        {
          pinType,
          marketId: pinType === 'market' ? '' : 0,
          targetPageSlug: pinType === 'discovery_page' ? firstActiveTagSlug : '',
          label: pinType === 'market' ? '' : 'Featured Topic',
          sortOrder: nextSortOrder(state.pins),
        },
      ],
    });
  };

  const removePin = (index: number) => {
    updateState({ pins: state.pins.filter((_, currentIndex) => currentIndex !== index) });
  };

  if (loading) {
    return (
      <LoadingSpinner label='Loading market discovery layouts' />
    );
  }

  return (
    <div className="min-w-0 space-y-5">
        <h3 className="text-title-sm font-semibold text-fg">Market discovery layout</h3>

        {message && <InlineAlert tone='success'>{message}</InlineAlert>}
        {error && <InlineAlert>{error}</InlineAlert>}

        <div className="grid gap-5 lg:grid-cols-[280px,minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <div className="panel p-4">
              <h4 className="text-body-sm font-semibold text-fg">Layout type</h4>
              <div className="mt-3 grid gap-2">
                {// Object.entries widens the keys to string; they are the layoutModes keys.
                (Object.entries(layoutModes) as Array<[ModeKey, LayoutMode]>).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedMode(key)}
                    aria-pressed={selectedMode === key}
                    className={`rounded-md border px-3 py-2.5 text-left text-body-sm transition-colors duration-fast ${
                      selectedMode === key
                        ? 'border-fg bg-surface-2 text-fg'
                        : 'border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'
                    }`}
                  >
                    <span className="block font-semibold">{item.label}</span>
                    <span className="mt-0.5 block font-mono text-caption text-fg-muted">{item.route}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel p-4">
              <h4 className="text-body-sm font-semibold text-fg">Persisted backend tables</h4>
              <div className="mt-3 flex flex-wrap gap-2">
                {persistedTables.map((table) => (
                  <Pill key={table}>{table}</Pill>
                ))}
              </div>
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <div className="flex flex-wrap gap-1 rounded-md bg-surface-2 p-0.5" role="group" aria-label="Editor views">
              {editorTabs.map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveEditorTab(tab.key)}
                  aria-pressed={activeEditorTab === tab.key}
                  className={`min-h-9 rounded-[5px] px-3 py-1.5 text-left text-body-sm font-medium transition-colors duration-fast ${
                    activeEditorTab === tab.key
                      ? 'bg-surface-1 text-fg shadow-[0_0_0_1px_rgb(var(--border-subtle))]'
                      : 'text-fg-muted hover:text-fg'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeEditorTab === 'layout' && (
              <div className="panel panel-pad min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h4 className="text-title-sm font-semibold text-fg">{selectedPageLabel}</h4>
                  <p className="mt-1 max-w-2xl text-body-sm text-fg-secondary">{mode.purpose}</p>
                  <p className="mt-1 font-mono text-caption text-fg-muted wrap-anywhere">{selectedRoute}</p>
                </div>
                <button
                  type="button"
                  disabled={saving || loadingSecondary || !canEditSelectedPage}
                  onClick={saveLayout}
                  className="btn btn-primary"
                >
                  {saving ? 'Saving…' : 'Save layout'}
                </button>
              </div>

              {selectedMode === 'secondary' && (
                <div className="mt-5 rounded-xl border border-border-subtle bg-surface-2 p-4">
                  <Field label="Secondary topic page">
                    <select
                      value={selectedSecondarySlug}
                      onChange={(event) => setSelectedSecondarySlug(event.target.value)}
                      className={textInputClass}
                    >
                      {activeTagOptions.length === 0 && <option value="">Create an active tag first</option>}
                      {activeTagOptions.map((tag) => (
                        <option key={tag.slug} value={tag.slug}>{tagOptionLabel(tag)}</option>
                      ))}
                    </select>
                  </Field>
                  <p className="mt-2 text-caption text-fg-muted">
                    Secondary pages are stored per active tag. The topic nav is inherited from the TOP /markets page; market pins here are independent and searched within this topic.
                  </p>
                  {loadingSecondary && <p className="mt-2 text-caption text-fg-muted">Loading selected topic page...</p>}
                </div>
              )}

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                <Field label="Page title" className="md:col-span-2">
                  <input
                    value={state.title}
                    maxLength={160}
                    onChange={(event) => updateState({ title: event.target.value })}
                    className={textInputClass}
                  />
                </Field>
                <Field label="Page description" className="md:col-span-2">
                  <textarea
                    value={state.description}
                    maxLength={500}
                    rows={3}
                    onChange={(event) => updateState({ description: event.target.value })}
                    className={textInputClass}
                  />
                </Field>
                <Field label="Empty CMS recommendation limit">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={state.defaultRecommendationLimit}
                    onChange={(event) => updateState({ defaultRecommendationLimit: Number(event.target.value || 1) })}
                    className={textInputClass}
                  />
                </Field>
                <Field label="Curated CMS recommendation limit">
                  <input
                    type="number"
                    min="1"
                    max="50"
                    value={state.curatedRecommendationLimit}
                    onChange={(event) => updateState({ curatedRecommendationLimit: Number(event.target.value || 1) })}
                    className={textInputClass}
                  />
                </Field>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {selectedMode === 'top' && (
                  <ToggleCard
                    title="Topic pins"
                    description="Create the persistent topic navigation bar. TOP Topic Pins appear on /markets and every secondary topic page."
                    checked={state.featuredTopicsEnabled}
                    onChange={(checked) => updateState({ featuredTopicsEnabled: checked })}
                  />
                )}
                <ToggleCard
                  title="Market pins"
                  description={selectedMode === 'secondary' ? 'Pin active markets for this topic page only.' : 'Pin active markets as large chart cards before long fallback lists.'}
                  checked={selectedMode === 'secondary' ? true : state.featuredMarketsEnabled}
                  onChange={(checked) => updateState({ featuredMarketsEnabled: checked })}
                />
              </div>

              <div className="mt-6 rounded-xl border border-border-subtle bg-surface-2 p-4">
                <h5 className="text-body-sm font-semibold text-fg">Selected render blocks</h5>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-body-sm text-fg-secondary">
                  {selectedBlocks.map((block) => (
                    <li key={block}>{block}</li>
                  ))}
                </ol>
              </div>
            </div>
            )}

            {selectedMode === 'top' && activeEditorTab === 'topicPins' && (
              <div className="panel panel-pad min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-title-sm font-semibold text-fg">Topic pins</h4>
                  <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
                    Topic pins build the persistent market topic nav bar. Each entry points to an active tag and appears on /markets and every /markets/topic/:slug page.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => addPin('discovery_page')}
                    disabled={activeTagOptions.length === 0}
                    className="btn btn-sm btn-secondary"
                    title={activeTagOptions.length === 0 ? 'Create an active tag before adding topic pins.' : 'Add a pinned topic from active tags.'}
                  >
                    Add topic pin
                  </button>
                  <button type="button" disabled={savingPins} onClick={savePins} className="btn btn-sm btn-primary">
                    {savingPins ? 'Saving…' : 'Save pins'}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill>{topicPins.length} topic pins</Pill>
              </div>
              <div className="mt-4 space-y-3">
                {topicPins.length === 0 && <p className="rounded-md border border-dashed border-border-strong p-4 text-body-sm text-fg-muted">No topic pins yet.</p>}
                {topicPins.map(({ pin, index }) => (
                  <div key={`topic-${pin.id || pin.targetPageSlug || index}`} className="grid gap-3 rounded-xl border border-border-subtle bg-surface-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,90px)]">
                    <Field label="Nav label">
                      <input value={pin.label || ''} onChange={(event) => updatePin(index, { label: event.target.value })} className={textInputClass} />
                    </Field>
                    <Field label="Target topic tag">
                      <select
                        value={pin.targetPageSlug || ''}
                        onChange={(event) => updatePin(index, { targetPageSlug: event.target.value })}
                        className={textInputClass}
                      >
                        {activeTagOptions.length === 0 && !pin.targetPageSlug && (
                          <option value="">Create an active tag first</option>
                        )}
                        {tagOptionsWithCurrent(activeTagOptions, pin.targetPageSlug).map((tag) => (
                          <option key={tag.slug} value={tag.slug}>
                            {tagOptionLabel(tag)}{tag.isActive === false ? ' - inactive or missing' : ''}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Order">
                      <input type="number" value={pin.sortOrder || index + 1} onChange={(event) => updatePin(index, { sortOrder: Number(event.target.value || 0) })} className={textInputClass} />
                    </Field>
                    <div className="md:col-span-3">
                      <button type="button" onClick={() => removePin(index)} className="btn btn-sm btn-danger">
                        Remove topic pin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            )}

            {activeEditorTab === 'marketPins' && (
            <div className="panel panel-pad min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-title-sm font-semibold text-fg">Market pins</h4>
                  <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
                    {selectedMode === 'secondary'
                      ? `Market pins render selected active ${selectedSecondarySlug || 'topic'} markets on this topic page only.`
                      : 'Market pins render selected active markets as featured chart cards. Search active markets, select one, then save.'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => addPin('market')} disabled={!canEditSelectedPage || loadingSecondary} className="btn btn-sm btn-secondary">Add market pin</button>
                  <button type="button" disabled={savingPins || !canEditSelectedPage || loadingSecondary} onClick={savePins} className="btn btn-sm btn-primary">
                    {savingPins ? 'Saving…' : 'Save pins'}
                  </button>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Pill>{marketPins.length} market pins</Pill>
              </div>
              <div className="mt-4 space-y-3">
                {marketPins.length === 0 && <p className="rounded-md border border-dashed border-border-strong p-4 text-body-sm text-fg-muted">No market pins yet.</p>}
                {marketPins.map(({ pin, index }) => (
                  <div key={`market-${pin.id || pin.marketId || index}`} className="grid gap-3 rounded-xl border border-border-subtle bg-surface-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,90px)]">
                    <MarketPinSearch pin={pin} tagSlug={selectedMode === 'secondary' ? selectedSecondarySlug : ''} onSelect={(marketId) => updatePin(index, { marketId: Number(marketId), label: '' })} />
                    <Field label="Order">
                      <input type="number" value={pin.sortOrder || index + 1} onChange={(event) => updatePin(index, { sortOrder: Number(event.target.value || 0) })} className={textInputClass} />
                    </Field>
                    <div className="md:col-span-2">
                      <button type="button" onClick={() => removePin(index)} className="btn btn-sm btn-danger">
                        Remove market pin
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            )}

            {activeEditorTab === 'preview' && <LayoutPreview mode={{ ...mode, route: selectedRoute }} state={state} />}
          </div>
        </div>
    </div>
  );
}

export default MarketDiscoveryLayoutEditor;
