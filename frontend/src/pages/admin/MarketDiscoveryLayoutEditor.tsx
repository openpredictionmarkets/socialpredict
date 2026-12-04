import { useEffect, useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { authenticatedApiRequest } from '../../api/httpClient';
import { queryKeys } from '../../api/queryKeys';
import { listAdminMarketTags } from '../../api/marketTagsApi';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import { EditorViewTabs } from './discovery/EditorViewTabs';
import { LayoutPreview } from './discovery/LayoutPreview';
import { LayoutSettingsPanel } from './discovery/LayoutSettingsPanel';
import { LayoutTypeSidebar } from './discovery/LayoutTypeSidebar';
import { MarketPinsPanel } from './discovery/MarketPinsPanel';
import { SecondaryTopicPicker } from './discovery/SecondaryTopicPicker';
import { TopicPinsPanel } from './discovery/TopicPinsPanel';
import {
  editorPageQuery,
  layoutModes,
  nextSortOrder,
  normalizePage,
  secondaryState,
  tagOptionLabel,
} from './discovery/layoutModel';
import type { AdminMarketTag, DiscoveryLayout } from '../../api/types';
import type { EditorPin, ModeKey, PageState } from './discovery/layoutModel';

const NO_TAGS: AdminMarketTag[] = [];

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

  const editable = canEditSelectedPage && !loadingSecondary;

  return (
    <div className="min-w-0 space-y-5">
      <h3 className="text-title-sm font-semibold text-fg">Market discovery layout</h3>

      {message && <InlineAlert tone='success'>{message}</InlineAlert>}
      {error && <InlineAlert>{error}</InlineAlert>}

      <div className="grid gap-5 lg:grid-cols-[280px,minmax(0,1fr)]">
        <LayoutTypeSidebar selectedMode={selectedMode} onSelect={setSelectedMode} />

        <div className="min-w-0 space-y-5">
          <EditorViewTabs tabs={editorTabs} active={activeEditorTab} onChange={setActiveEditorTab} />

          {activeEditorTab === 'layout' && (
            <LayoutSettingsPanel
              title={selectedPageLabel}
              purpose={mode.purpose}
              route={selectedRoute}
              selectedMode={selectedMode}
              state={state}
              blocks={selectedBlocks}
              saving={saving}
              editable={editable}
              topicPicker={selectedMode === 'secondary' && (
                <SecondaryTopicPicker
                  value={selectedSecondarySlug}
                  onChange={setSelectedSecondarySlug}
                  options={activeTagOptions}
                  loading={loadingSecondary}
                />
              )}
              onChange={updateState}
              onSave={saveLayout}
            />
          )}

          {selectedMode === 'top' && activeEditorTab === 'topicPins' && (
            <TopicPinsPanel
              pins={topicPins}
              saving={savingPins}
              onAdd={() => addPin('discovery_page')}
              onSave={savePins}
              onUpdate={updatePin}
              onRemove={removePin}
              tagOptions={activeTagOptions}
            />
          )}

          {activeEditorTab === 'marketPins' && (
            <MarketPinsPanel
              pins={marketPins}
              saving={savingPins}
              onAdd={() => addPin('market')}
              onSave={savePins}
              onUpdate={updatePin}
              onRemove={removePin}
              editable={editable}
              isTopicPage={selectedMode === 'secondary'}
              topicSlug={selectedSecondarySlug}
            />
          )}

          {activeEditorTab === 'preview' && <LayoutPreview mode={{ ...mode, route: selectedRoute }} state={state} />}
        </div>
      </div>
    </div>
  );
}

export default MarketDiscoveryLayoutEditor;
