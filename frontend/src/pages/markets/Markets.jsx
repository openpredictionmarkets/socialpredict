import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import MarketsByStatusTable from '../../components/tables/MarketsByStatusTable';
import GlobalSearchBar from '../../components/search/GlobalSearchBar';
import SearchResultsTable from '../../components/tables/SearchResultsTable';
import FeaturedMarketPins from '../../components/markets/FeaturedMarketPins';
import { marketTagChipClassFor } from '../../components/markets/MarketTagChips';
import Segmented from '../../components/ui/Segmented';
import Icon from '../../components/ui/Icon';
import { apiRequest } from '../../api/httpClient';
import { listMarketTags } from '../../api/marketTagsApi';
import { useAuth } from '../../helpers/AuthContent';
import {
  attachTagsToPins,
  defaultDiscoveryLayout,
  hasCuratedBlocks,
  normalizeDiscoveryLayout,
  slugTitle,
  sortBySortOrder,
} from './discovery';

const MARKET_LIST_PAGE_SIZE = 20;
const STATUS_OPTIONS = [
  { value: 'active', label: 'Open' },
  { value: 'closed', label: 'Closed' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'all', label: 'All' },
];

const TopicNav = ({ topicPins, currentSlug }) => (
  <nav aria-label='Topics' className='-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0'>
    <ul className='flex min-w-max gap-2'>
      <li>
        <Link
          to='/markets'
          aria-current={!currentSlug ? 'page' : undefined}
          className={`inline-flex h-9 items-center rounded-md border px-3 text-body-sm font-medium transition-colors duration-fast ${
            !currentSlug ? 'border-fg bg-fg text-canvas' : 'border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'
          }`}
        >
          All topics
        </Link>
      </li>
      {topicPins.map((pin) => {
        const active = pin.targetPageSlug === currentSlug;
        return (
          <li key={`topic-${pin.id || pin.targetPageSlug || pin.sortOrder}`}>
            <Link
              to={pin.targetPageSlug ? `/markets/topic/${pin.targetPageSlug}` : '#'}
              aria-current={active ? 'page' : undefined}
              title={pin.tag?.description || undefined}
              className={`inline-flex h-9 items-center rounded-md border px-3 text-body-sm font-medium transition-colors duration-fast ${
                active ? 'border-fg bg-fg text-canvas' : 'border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'
              }`}
            >
              {pin.label || slugTitle(pin.targetPageSlug) || 'Topic'}
            </Link>
          </li>
        );
      })}
    </ul>
  </nav>
);

const useMarketTags = () => {
  const [tagsBySlug, setTagsBySlug] = useState({});
  useEffect(() => {
    let ignore = false;
    listMarketTags()
      .then((result) => {
        if (ignore) return;
        const bySlug = {};
        (result.tags || []).forEach((tag) => {
          if (tag.slug) bySlug[tag.slug] = tag;
        });
        setTagsBySlug(bySlug);
      })
      .catch(() => !ignore && setTagsBySlug({}));
    return () => {
      ignore = true;
    };
  }, []);
  return tagsBySlug;
};

const useDiscoveryLayout = ({ isTopicPage, topicSlug, discoverySlug, tagsBySlug }) => {
  const [layout, setLayout] = useState(defaultDiscoveryLayout);
  const [topicPins, setTopicPins] = useState([]);

  useEffect(() => {
    let ignore = false;
    const fallback = isTopicPage
      ? {
          title: slugTitle(topicSlug) || 'Topic markets',
          description: 'Browse and search markets in this topic.',
          primaryTagSlug: topicSlug,
          searchScope: 'tag',
          featuredMarketsEnabled: true,
          recommendationLimit: 5,
        }
      : {};

    const load = async () => {
      try {
        const [pageLayout, topLayout] = await Promise.all([
          apiRequest(`/v0/content/market-discovery/${discoverySlug}`, { fallbackMessage: 'Failed to load market discovery layout' }),
          isTopicPage
            ? apiRequest('/v0/content/market-discovery/markets', { fallbackMessage: 'Failed to load market topic navigation' })
            : Promise.resolve(null),
        ]);
        if (ignore) return;
        const normalized = normalizeDiscoveryLayout(pageLayout, fallback);
        const enriched = { ...normalized, pins: attachTagsToPins(normalized.pins, tagsBySlug) };
        const navLayout = isTopicPage ? normalizeDiscoveryLayout(topLayout || {}, {}) : enriched;
        setLayout(enriched);
        setTopicPins(
          navLayout.featuredTopicsEnabled
            ? attachTagsToPins(navLayout.pins || [], tagsBySlug).filter((pin) => pin.pinType === 'discovery_page')
            : []
        );
      } catch {
        if (!ignore) {
          setLayout(normalizeDiscoveryLayout({}, fallback));
          setTopicPins([]);
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [isTopicPage, topicSlug, discoverySlug, tagsBySlug]);

  return { layout, topicPins };
};

function Markets() {
  const { slug: topicSlugParam } = useParams();
  const topicSlug = topicSlugParam || '';
  const isTopicPage = Boolean(topicSlug);
  const discoverySlug = isTopicPage ? topicSlug : 'markets';
  const { isLoggedIn, usertype } = useAuth();
  const tagsBySlug = useMarketTags();
  const { layout, topicPins: persistentTopicPins } = useDiscoveryLayout({ isTopicPage, topicSlug, discoverySlug, tagsBySlug });
  const [status, setStatus] = useState('active');
  const [searchResults, setSearchResults] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    setSearchResults(null);
    setIsSearching(false);
  }, [topicSlug]);

  const pins = sortBySortOrder(layout.pins || []);
  const topicPins = persistentTopicPins.length > 0 ? persistentTopicPins : !isTopicPage ? pins.filter((p) => p.pinType === 'discovery_page') : [];
  const marketPins = pins.filter((p) => p.pinType === 'market');
  const tagScope = isTopicPage ? topicSlug : layout.searchScope === 'tag' ? layout.primaryTagSlug : '';
  const scopeTag = tagsBySlug[tagScope];
  const showFeatured = !isSearching && hasCuratedBlocks(layout) && layout.featuredMarketsEnabled;

  return (
    <div className='space-y-6'>
      <header className='flex flex-wrap items-end justify-between gap-4'>
        <div className='min-w-0'>
          <h1 className='page-title'>{layout.title || 'Markets'}</h1>
          {layout.description && <p className='mt-1.5 max-w-prose text-body text-fg-secondary'>{layout.description}</p>}
          {tagScope && (
            <p className='mt-2 flex items-center gap-2 text-caption text-fg-muted'>
              Topic
              <span className={`inline-flex items-center rounded-sm border px-1.5 py-0.5 text-micro font-semibold ${marketTagChipClassFor(scopeTag)}`}>
                {scopeTag?.displayName || slugTitle(tagScope)}
              </span>
            </p>
          )}
        </div>
        {isLoggedIn && usertype !== 'ADMIN' && (
          <Link to='/create' className='btn btn-primary hidden md:inline-flex'>
            <Icon name='plus' size={18} />
            New market
          </Link>
        )}
      </header>

      {topicPins.length > 0 && <TopicNav topicPins={topicPins} currentSlug={topicSlug} />}

      {showFeatured && <FeaturedMarketPins marketPins={marketPins} discoverySlug={discoverySlug} />}

      <section aria-label='Market list' className='space-y-3'>
        <div className='flex flex-col gap-3 sm:flex-row sm:items-center'>
          <GlobalSearchBar
            onSearchResults={setSearchResults}
            currentStatus={status}
            isSearching={isSearching}
            setIsSearching={setIsSearching}
            tagSlug={tagScope}
            className='flex-1'
          />
          <Segmented legend='Market status' options={STATUS_OPTIONS} value={status} onChange={setStatus} fill className='sm:w-auto [&>div]:h-11 [&>div]:items-center' />
        </div>
        {isSearching ? (
          <SearchResultsTable searchResults={searchResults} />
        ) : (
          <MarketsByStatusTable status={status} limit={MARKET_LIST_PAGE_SIZE} tagSlug={tagScope} discoverySlug={discoverySlug} />
        )}
      </section>
    </div>
  );
}

export default Markets;
