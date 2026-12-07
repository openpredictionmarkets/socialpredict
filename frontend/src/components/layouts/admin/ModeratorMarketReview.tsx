import { useEffect, useState } from 'react';
import SiteTabs from '../../tabs/SiteTabs';
import { AdminMarketQueue } from './review/AdminMarketQueue';
import { DescriptionAmendmentQueue } from './review/DescriptionAmendmentQueue';
import { MarketGroupAnswerAdditionQueue } from './review/MarketGroupAnswerAdditionQueue';
import { MarketStewardshipQueue } from './review/MarketStewardshipQueue';
import { MarketTaxonomyAdmin } from './review/MarketTaxonomyAdmin';
import { ReviewQueueShortcuts } from './review/ReviewQueueShortcuts';
import { useReviewWorkCounts } from './review/useReviewWorkCounts';

const reviewTabs = [
  { label: 'Pending Review', status: 'proposed' },
  { label: 'Published', status: 'published' },
  { label: 'Rejected', status: 'rejected' },
];

const formatBadgeCount = (count: number | undefined) => {
  const numericCount = Number(count || 0);
  if (numericCount <= 0) return '';
  return numericCount > 99 ? '99+' : String(numericCount);
};

function ModeratorMarketReview({ defaultTab = 'Pending Review' }: { defaultTab?: string }) {
  const counts = useReviewWorkCounts();
  const [activeTab, setActiveTab] = useState(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab || 'Pending Review');
  }, [defaultTab]);

  const badgeForTab = (label: string) => {
    if (label === 'Pending Review') return formatBadgeCount(counts.pendingMarkets);
    if (label === 'Description Amendments') return formatBadgeCount(counts.pendingAmendments);
    if (label === 'Answer Additions') return formatBadgeCount(counts.pendingAnswers);
    return '';
  };

  const tabsData = [
    ...reviewTabs.map((tab) => ({
      label: tab.label,
      badge: badgeForTab(tab.label),
      content: <AdminMarketQueue status={tab.status} />,
    })),
    {
      label: 'Stewardship',
      content: <MarketStewardshipQueue />,
    },
    {
      label: 'Description Amendments',
      badge: badgeForTab('Description Amendments'),
      content: <DescriptionAmendmentQueue />,
    },
    {
      label: 'Answer Additions',
      badge: badgeForTab('Answer Additions'),
      content: <MarketGroupAnswerAdditionQueue />,
    },
    {
      label: 'Tags',
      content: <MarketTaxonomyAdmin />,
    },
  ];

  return (
    <section className="min-w-0 space-y-5" aria-labelledby="review-markets-heading">
      <div>
        <h2 id="review-markets-heading" className="section-title">Review markets</h2>
        <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
          Review markets, amendments, answer options, stewardship, and tags from one operational queue.
        </p>
      </div>

      <ReviewQueueShortcuts
        activeTab={activeTab}
        counts={counts}
        onSelect={setActiveTab}
      />

      <SiteTabs
        tabs={tabsData}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        label="Review queues"
      />
    </section>
  );
}

export default ModeratorMarketReview;
