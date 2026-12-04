import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import MarketTagChips from '../../markets/MarketTagChips';
import { CHIP_CLASS } from '../../ui/Market';
import type { ReactNode } from 'react';
import type { AdminMarketTag, LifecycleMarket, MarketGroupLink, MarketGroupReviewLink, MarketStewardshipAudit } from '../../../api/types';

// Admin and profile rows carry the short review link; owned-markets rows carry the full group link with its audit fields.
type LifecycleGroup = MarketGroupReviewLink & Partial<MarketGroupLink>;

// Owned-markets rows are plain markets, whose lifecycleStatus is omitempty; the table falls back to status.
export type LifecycleRow = Omit<LifecycleMarket, 'marketGroup' | 'childMarkets' | 'lifecycleStatus'> & { lifecycleStatus?: string; marketGroup?: LifecycleGroup; childMarkets?: LifecycleRow[] };

interface MarketLifecycleTableProps {
  markets?: LifecycleRow[];
  emptyMessage?: ReactNode;
  showCreator?: boolean;
  showSteward?: boolean;
  actions?: ((market: LifecycleRow) => ReactNode) | null;
}

const formatDate = (value: string | undefined) => {
  if (!value) return 'n/a';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'n/a';
  return date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

const STATUS_CHIP: Record<string, string> = { published: CHIP_CLASS.yes, proposed: CHIP_CLASS.warning, rejected: CHIP_CLASS.no };
const titleCase = (text: string) => String(text).charAt(0).toUpperCase() + String(text).slice(1);

const statusLabel = (market: LifecycleRow) => market.lifecycleStatus || market.status || 'unknown';

const marketLabel = (value: string | undefined, fallback: string) => {
  const label = String(value || '').trim();
  return label || fallback;
};

const uniqueTagsBySlug = (markets: LifecycleRow[] = []) => {
  const seen = new Set<string | number>();
  const tags: AdminMarketTag[] = [];
  markets.forEach((market) => {
    (market.tags || []).forEach((tag) => {
      const key = tag.slug || tag.id || tag.displayName;
      if (!key || seen.has(key)) {
        return;
      }
      seen.add(key);
      tags.push(tag);
    });
  });
  return tags;
};

export const groupLifecycleMarketRows = (markets: LifecycleRow[] = []) => {
  const rows: LifecycleRow[] = [];
  const groups = new Map<number, LifecycleRow & { childMarkets: LifecycleRow[] }>();

  markets.forEach((market) => {
    if (market.isMarketGroup && market.marketGroup?.id) {
      rows.push({
        ...market,
        rowKey: market.rowKey || `group:${market.marketGroup.id}`,
        tags: market.tags?.length ? market.tags : uniqueTagsBySlug(market.childMarkets || []),
      });
      return;
    }

    const group = market.marketGroup;
    if (!group?.id) {
      rows.push({ ...market, rowKey: `market:${market.id}` });
      return;
    }

    const existing = groups.get(group.id);
    if (!existing) {
      const row = {
        ...market,
        id: group.id,
        rowKey: `group:${group.id}`,
        isMarketGroup: true,
        questionTitle: group.questionTitle || market.questionTitle,
        description: group.description || '',
        creatorUsername: group.creatorUsername || market.creatorUsername,
        stewardUsername: group.stewardUsername || market.stewardUsername || market.creatorUsername,
        lifecycleStatus: group.lifecycleStatus || market.lifecycleStatus,
        status: group.status || market.status,
        proposalCost: group.proposalCost ?? market.proposalCost,
        approvedBy: group.approvedBy ?? market.approvedBy,
        approvedAt: group.approvedAt ?? market.approvedAt,
        rejectedBy: group.rejectedBy ?? market.rejectedBy,
        rejectedAt: group.rejectedAt ?? market.rejectedAt,
        rejectionReason: group.rejectionReason ?? market.rejectionReason,
        createdAt: group.createdAt || market.createdAt,
        updatedAt: group.updatedAt || market.updatedAt,
        marketGroup: group,
        childMarkets: [market],
        tags: uniqueTagsBySlug([market]),
      };
      groups.set(group.id, row);
      rows.push(row);
      return;
    }

    existing.childMarkets.push(market);
    existing.childMarkets.sort((left, right) => {
      const leftOrder = Number(left.marketGroup?.displayOrder ?? left.id ?? 0);
      const rightOrder = Number(right.marketGroup?.displayOrder ?? right.id ?? 0);
      return leftOrder - rightOrder;
    });
    existing.tags = uniqueTagsBySlug(existing.childMarkets);
  });

  return rows;
};

const MarketLabels = ({ market }: { market: LifecycleRow }) => (
  <p className='text-caption text-fg-muted'>
    Outcomes: <span className='font-medium text-yes'>{marketLabel(market.yesLabel, 'Yes')}</span>
    {' / '}
    <span className='font-medium text-no'>{marketLabel(market.noLabel, 'No')}</span>
  </p>
);

const MarketGroupChildren = ({ market }: { market: LifecycleRow }) => {
  const children = Array.isArray(market.childMarkets) ? market.childMarkets : [];
  if (!market.isMarketGroup || !children.length) return null;
  return (
    <ul className='flex flex-wrap gap-1.5' aria-label='Answers'>
      {children.map((child) => (
        <li key={child.id} className='chip chip-neutral max-w-full'>
          <span className='truncate'>{child.marketGroup?.answerLabel || child.questionTitle || `Market #${child.id}`}</span>
          <span className='font-mono text-fg-muted'>#{child.id}</span>
        </li>
      ))}
    </ul>
  );
};

const StewardshipAuditTrail = ({ audits = [] }: { audits?: MarketStewardshipAudit[] }) =>
  audits.map((audit, index) => (
    <li key={audit.id || `${audit.createdAt || 'audit'}-${index}`}>
      Steward changed from {audit.fromStewardUsername || 'n/a'} to {audit.toStewardUsername || 'n/a'}
      {audit.actorUsername ? ` by ${audit.actorUsername}` : ''}
      {audit.createdAt ? `, ${formatDate(audit.createdAt)}` : ''}
      {audit.reason && <span className='block text-fg-muted'>Reason: {audit.reason}</span>}
    </li>
  ));

const ReviewTrail = ({ market }: { market: LifecycleRow }) => {
  const audits = market.stewardshipAudits || [];
  const pending = !market.approvedBy && !market.rejectedBy && !audits.length;
  return (
    <ul className='space-y-1 text-caption text-fg-secondary'>
      {// An unset cost compares as false.
      market.proposalCost! > 0 && <li>Proposal cost: {market.proposalCost} credits</li>}
      {market.approvedBy && <li>Approved by {market.approvedBy}, {formatDate(market.approvedAt)}</li>}
      {market.rejectedBy && <li>Rejected by {market.rejectedBy}, {formatDate(market.rejectedAt)}</li>}
      {market.rejectionReason && <li className='text-no'>Reason: {market.rejectionReason}</li>}
      <StewardshipAuditTrail audits={audits} />
      {pending && <li className='text-fg-muted'>Awaiting admin review</li>}
    </ul>
  );
};

// Responsive list (not a wide table) so long titles and review trails never force sideways scrolling.
const MarketLifecycleTable = ({ markets = [], emptyMessage, showCreator = false, showSteward = false, actions }: MarketLifecycleTableProps) => {
  const [expandedDescriptions, setExpandedDescriptions] = useState<Record<string, boolean>>({});
  const displayMarkets = useMemo(() => groupLifecycleMarketRows(markets), [markets]);

  const toggleDescription = (marketId: string | number) => {
    setExpandedDescriptions((current) => ({ ...current, [marketId]: !current[marketId] }));
  };

  if (!displayMarkets.length) {
    return <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{emptyMessage || 'No markets found.'}</p>;
  }

  return (
    <ul className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
      {displayMarkets.map((market) => {
        const rowKey = market.rowKey || market.id;
        const firstChildId = market.childMarkets?.[0]?.id;
        const viewMarketId = market.isMarketGroup ? firstChildId : market.id;
        const status = statusLabel(market);
        const expanded = expandedDescriptions[rowKey];
        const descriptionId = `lifecycle-desc-${String(rowKey).replace(/[^a-zA-Z0-9-]/g, '-')}`;
        const people = [
          showCreator && ['Creator', market.creatorUsername],
          showSteward && ['Steward', market.stewardUsername || market.creatorUsername],
        ].filter(Boolean) as Array<[string, string | undefined]>;

        return (
          <li key={rowKey} className='grid gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_16rem]'>
            <div className='min-w-0 space-y-2'>
              <div className='flex flex-wrap items-center gap-2'>
                <span className={STATUS_CHIP[status] || CHIP_CLASS.neutral}>{titleCase(status)}</span>
                {market.isMarketGroup && (
                  <span className={CHIP_CLASS.info}>
                    Grouped · {(market.childMarkets || []).length || market.marketGroup?.answerCount || 0} answers
                  </span>
                )}
                <span className='font-mono text-caption text-fg-muted'>
                  {market.isMarketGroup ? `Group ${market.marketGroup?.id || market.id}` : `#${market.id}`}
                </span>
              </div>
              <h3 className='text-body font-semibold text-fg wrap-anywhere'>
                {status === 'published' && viewMarketId ? (
                  <Link to={`/markets/${viewMarketId}`} className='rounded-sm underline-offset-2 hover:underline'>
                    {market.questionTitle}
                  </Link>
                ) : (
                  market.questionTitle
                )}
              </h3>
              {market.description && (
                <div className='max-w-prose text-body-sm text-fg-secondary'>
                  <p id={descriptionId} className={expanded ? 'whitespace-pre-wrap wrap-anywhere' : 'line-clamp-2 wrap-anywhere'}>
                    {market.description}
                  </p>
                  {(market.description.length > 160 || market.description.includes('\n')) && (
                  <button type='button' onClick={() => toggleDescription(rowKey)} aria-expanded={Boolean(expanded)} aria-controls={descriptionId} className='link mt-1 text-caption'>
                    {expanded ? 'Show less' : 'Show full description'}
                  </button>
                  )}
                </div>
              )}
              <MarketTagChips tags={market.tags || []} />
              <MarketGroupChildren market={market} />
              {!market.isMarketGroup && <MarketLabels market={market} />}
            </div>
            <div className='min-w-0 space-y-3 lg:border-l lg:border-border-subtle lg:pl-4'>
              <dl className='grid grid-cols-2 gap-x-4 gap-y-1 text-caption lg:grid-cols-1'>
                {people.map(([label, name]) => (
                  <div key={label} className='min-w-0'>
                    <dt className='text-fg-muted'>{label}</dt>
                    <dd className='truncate font-medium text-fg'>{name ? `@${name}` : 'n/a'}</dd>
                  </div>
                ))}
                <div>
                  <dt className='text-fg-muted'>Created</dt>
                  <dd className='font-medium text-fg'>{formatDate(market.createdAt)}</dd>
                </div>
              </dl>
              <ReviewTrail market={market} />
              {actions && <div className='min-w-0'>{actions(market)}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
};

export default MarketLifecycleTable;
