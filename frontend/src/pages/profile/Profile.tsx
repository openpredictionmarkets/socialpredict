import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import type { Location } from 'react-router';
import { useAuth } from '../../helpers/AuthContent';
import PrivateUserInfoLayout from '../../components/layouts/profile/private/PrivateUserInfoLayout';
import PortfolioTabContent from '../../components/layouts/profile/public/PortfolioTabContent';
import UserFinancialStatementsLayout from '../../components/layouts/profile/public/UserFinancialStatementsLayout';
import MarketLifecycleTable, { groupLifecycleMarketRows } from '../../components/layouts/profile/MarketLifecycleTable';
import SiteTabs from '../../components/tabs/SiteTabs';
import useUserData from '../../hooks/useUserData';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { listMyLifecycleMarkets } from '../../api/lifecycleMarketsApi';
import { listMyMarketDescriptionAmendments } from '../../api/marketDescriptionAmendmentsApi';
import MarkdownLite from '../../components/markdown/MarkdownLite';
import Segmented from '../../components/ui/Segmented';
import Icon from '../../components/ui/Icon';
import { CHIP_CLASS } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { ProfileHeader, RangePager } from '../../components/layouts/profile/ProfileKit';
import {
  listMarketGroupAnswerAdditionsForReview,
  reviewMarketGroupAnswerAdditionForSteward,
} from '../../api/marketsApi';
import type { ChangeEventHandler, Dispatch, ReactNode, SetStateAction } from 'react';
import type { CreateMarketResponse, MarketDescriptionAmendment, MarketGroupAnswerAddition, PrivateProfile } from '../../api/types';
import type { LifecycleRow } from '../../components/layouts/profile/MarketLifecycleTable';

// A grouped amendment row stands for the same amendment on each of the group's answers.
type AmendmentRow = MarketDescriptionAmendment & { childAmendments?: MarketDescriptionAmendment[] };

interface MarketChangeArgs {
  marketType: string;
  amendment?: AmendmentRow | null;
  answerOption?: MarketGroupAnswerAddition | null;
}

interface MarketChange {
  key: string;
  marketType: string;
  title: string;
  href: string;
  amendments: AmendmentRow[];
  answerOptions: MarketGroupAnswerAddition[];
  groupId: number;
  marketId: number;
}

interface PageInfo {
  start: number;
  total: number;
  rows: unknown[];
  hasPrevious: boolean;
  hasNext: boolean;
}

// Set by the create page after a proposal.
interface ProfileLocationState {
  proposedMarket?: Pick<CreateMarketResponse, 'id' | 'questionTitle'>;
  marketCreationCost?: number | null;
}

interface SearchFieldProps {
  id: string;
  label: ReactNode;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  placeholder: string;
  busy?: boolean;
}

interface ProfileMarketChangeCardProps {
  change: MarketChange;
  status: string;
  reasonById: Record<number, string>;
  busyAdditionId: number | null;
  onReasonChange: (additionId: number, reason: string) => void;
  onReviewAddition: (addition: MarketGroupAnswerAddition, nextStatus: string) => void;
}

const ErrorMessage = ({ message }: { message: ReactNode }) => <InlineAlert>{message}</InlineAlert>;

const formatTimestamp = (value: string | null | undefined) => (value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '');
const REVIEW_CHIP: Record<string, string> = { pending: CHIP_CLASS.warning, approved: CHIP_CLASS.yes, rejected: CHIP_CLASS.no };
const sentence = (text: string | null | undefined) => String(text || '').charAt(0).toUpperCase() + String(text || '').slice(1);

const SearchField = ({ id, label, value, onChange, placeholder, busy }: SearchFieldProps) => (
  <div>
    <label htmlFor={id} className='field-label'>
      {label}
    </label>
    <div className='relative'>
      <Icon name='search' size={16} className='pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-muted' />
      <input id={id} type='search' value={value} onChange={onChange} placeholder={placeholder} className='input pl-9 pr-9' />
      {busy && <span aria-hidden='true' className='absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-border-subtle border-t-fg-secondary' />}
    </div>
  </div>
);

const EmptyNote = ({ children }: { children?: ReactNode }) => <p className='panel panel-pad py-10 text-center text-body-sm text-fg-muted'>{children}</p>;

const lifecycleTabByStatus: Record<string, string> = {
  proposed: 'Proposed Markets',
  published: 'Published Markets',
  rejected: 'Rejected Markets',
};

const amendmentTabByStatus: Record<string, string> = {
  pending: 'Pending Amendments',
  approved: 'Approved Amendments',
  rejected: 'Rejected Amendments',
};

const answerOptionTabByStatus: Record<string, string> = {
  pending: 'Pending Answer Options',
  approved: 'Approved Answer Options',
  rejected: 'Rejected Answer Options',
};

const lifecycleShortLabelByStatus: Record<string, string> = {
  proposed: 'Proposed',
  published: 'Published',
  rejected: 'Rejected',
};

const reviewShortLabelByStatus: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

const accountTabLabels = ['Details', 'Portfolio', 'Financials'];
const LEGACY_ACCOUNT_TAB: Record<string, string> = { 'User Info': 'Details' };
const PROFILE_PAGE_SIZE = 20;
const pagedRows = <T,>(rows: T[] = [], page = 0) => {
  const total = rows.length;
  const maxPage = Math.max(0, Math.ceil(total / PROFILE_PAGE_SIZE) - 1);
  const currentPage = Math.min(Math.max(0, page), maxPage);
  const start = currentPage * PROFILE_PAGE_SIZE;
  return {
    currentPage,
    start,
    total,
    rows: rows.slice(start, start + PROFILE_PAGE_SIZE),
    hasPrevious: currentPage > 0,
    hasNext: start + PROFILE_PAGE_SIZE < total,
  };
};

const ProfilePaginationControls = ({ label, pageInfo, onPageChange }: { label: string; pageInfo: PageInfo; onPageChange: Dispatch<SetStateAction<number>> }) => (
  <RangePager
    label={label}
    start={pageInfo.start}
    count={pageInfo.rows.length}
    total={pageInfo.total}
    hasPrevious={pageInfo.hasPrevious}
    hasNext={pageInfo.hasNext}
    onPrevious={() => onPageChange((current) => Math.max(0, current - 1))}
    onNext={() => onPageChange((current) => current + 1)}
  />
);

const statusFromLegacyTab = (label: string, lookup: Record<string, string>) => {
  const entry = Object.entries(lookup).find(([, tabLabel]) => tabLabel === label);
  return entry?.[0] || '';
};

const ProfileAccountTabs = ({ username, userData, defaultTab }: { username: string; userData: PrivateProfile; defaultTab: string }) => {
  const tabsData = [
    {
      label: 'Details',
      content: <PrivateUserInfoLayout userData={userData} />,
    },
    {
      label: 'Portfolio',
      content: <PortfolioTabContent username={username} />,
    },
    {
      label: 'Financials',
      content: <UserFinancialStatementsLayout username={username} />,
    },
  ];

  return <SiteTabs tabs={tabsData} defaultTab={defaultTab} label='Account sections' />;
};

const STATUS_OPTIONS = (lookup: Record<string, string>) => Object.entries(lookup).map(([value, label]) => ({ value, label }));

const ProfileMarketsTabs = ({ defaultStatus }: { defaultStatus: string }) => {
  const [status, setStatus] = useState(lifecycleShortLabelByStatus[defaultStatus] ? defaultStatus : 'proposed');
  return (
    <div className='space-y-4'>
      <Segmented legend='Market status' options={STATUS_OPTIONS(lifecycleShortLabelByStatus)} value={status} onChange={setStatus} />
      <ProfileMarketLifecycleTab key={status} status={status} />
    </div>
  );
};

const amendmentNumber = (version: number | null | undefined) => Math.max(1, Number(version || 2) - 1);

const isGroupedAmendment = (amendment: AmendmentRow | null | undefined) => Boolean(amendment?.marketGroup?.id);

const amendmentRowKey = (amendment: AmendmentRow) => {
  if (!isGroupedAmendment(amendment)) {
    return `amendment:${amendment?.id}`;
  }
  return [
    'group-amendment',
    // isGroupedAmendment checked the group link.
    amendment.marketGroup!.id,
    amendment.status,
    amendment.body,
    amendment.createdBy,
    amendment.submitReason || '',
  ].join('|');
};

const compactDescriptionAmendments = (amendments: MarketDescriptionAmendment[] = []) => {
  const rows: AmendmentRow[] = [];
  const groups = new Map<string, AmendmentRow & { childAmendments: MarketDescriptionAmendment[] }>();

  amendments.forEach((amendment) => {
    if (!isGroupedAmendment(amendment)) {
      rows.push({ ...amendment, childAmendments: [amendment] });
      return;
    }

    const key = amendmentRowKey(amendment);
    const existing = groups.get(key);
    if (!existing) {
      // isGroupedAmendment checked the group link.
      const row = {
        ...amendment,
        marketTitle: amendment.marketGroup!.questionTitle || amendment.marketTitle,
        marketDescription: amendment.marketGroup!.description || amendment.marketDescription,
        childAmendments: [amendment],
      };
      groups.set(key, row);
      rows.push(row);
      return;
    }

    existing.childAmendments.push(amendment);
    existing.childAmendments.sort((left, right) => Number(left.marketId || 0) - Number(right.marketId || 0));
  });

  return rows;
};

const marketChangeKey = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    return `group:${amendment?.marketGroup?.id || answerOption?.groupId || 0}`;
  }
  return `market:${amendment?.marketId || 0}`;
};

const marketChangeTitle = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    return amendment?.marketGroup?.questionTitle ||
      amendment?.marketTitle ||
      answerOption?.marketGroup?.questionTitle ||
      answerOption?.groupTitle ||
      `Grouped market #${answerOption?.groupId || amendment?.marketGroup?.id || ''}`;
  }
  return amendment?.marketTitle || `Market #${amendment?.marketId || ''}`;
};

const marketChangeHref = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    const childMarketId = amendment?.marketId || answerOption?.marketId;
    if (childMarketId) {
      return `/markets/${childMarketId}`;
    }
    const groupId = amendment?.marketGroup?.id || answerOption?.groupId;
    return groupId ? `/markets/group/${groupId}` : '#';
  }
  return amendment?.marketId ? `/markets/${amendment.marketId}` : '#';
};

const groupProfileMarketChanges = ({ marketType, amendments = [], answerOptions = [] }: { marketType: string; amendments?: MarketDescriptionAmendment[]; answerOptions?: MarketGroupAnswerAddition[] }) => {
  const rows = new Map<string, MarketChange>();

  const ensureRow = ({ amendment = null, answerOption = null }: Omit<MarketChangeArgs, 'marketType'>) => {
    const key = marketChangeKey({ marketType, amendment, answerOption });
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        marketType,
        title: marketChangeTitle({ marketType, amendment, answerOption }),
        href: marketChangeHref({ marketType, amendment, answerOption }),
        amendments: [],
        answerOptions: [],
        groupId: amendment?.marketGroup?.id || answerOption?.groupId || 0,
        marketId: amendment?.marketId || answerOption?.marketId || 0,
      });
    }
    // Set just above when missing.
    const row = rows.get(key)!;
    if (row.href === '#' || row.href === '/markets/group/0') {
      row.href = marketChangeHref({ marketType, amendment, answerOption });
    }
    if (!row.title || row.title.endsWith('#')) {
      row.title = marketChangeTitle({ marketType, amendment, answerOption });
    }
    return row;
  };

  compactDescriptionAmendments(amendments).forEach((amendment) => {
    ensureRow({ amendment }).amendments.push(amendment);
  });

  answerOptions.forEach((answerOption) => {
    ensureRow({ answerOption }).answerOptions.push(answerOption);
  });

  return Array.from(rows.values()).sort((left, right) => left.title.localeCompare(right.title));
};

const normalizedSearch = (value: string | null | undefined) => String(value || '').trim().toLowerCase();

const marketChangeSearchText = (change: MarketChange) => [
  change.title,
  change.key,
  change.marketType,
  change.groupId ? `group ${change.groupId}` : '',
  change.marketId ? `market ${change.marketId}` : '',
  ...(change.amendments || []).flatMap((amendment) => [
    amendment.marketTitle,
    amendment.marketDescription,
    amendment.body,
    amendment.submitReason,
    amendment.createdBy,
    amendment.marketId ? `market ${amendment.marketId}` : '',
    amendment.marketGroup?.questionTitle,
    amendment.marketGroup?.answerLabel,
    amendment.marketGroup?.id ? `group ${amendment.marketGroup.id}` : '',
    ...(amendment.childAmendments || []).map((child) => child.marketGroup?.answerLabel || `market ${child.marketId}`),
  ]),
  ...(change.answerOptions || []).flatMap((addition) => [
    addition.groupTitle,
    addition.answerLabel,
    addition.proposedBy,
    addition.reviewedBy,
    addition.rejectionReason,
    addition.groupId ? `group ${addition.groupId}` : '',
    addition.marketId ? `market ${addition.marketId}` : '',
    addition.marketGroup?.questionTitle,
  ]),
].filter(Boolean).join(' ').toLowerCase();

const filterMarketChanges = (changes: MarketChange[], query: string) => {
  const needle = normalizedSearch(query);
  if (!needle) {
    return changes;
  }
  return changes.filter((change) => marketChangeSearchText(change).includes(needle));
};

const ProfileMarketChangesTabs = ({ defaultMarketType, defaultStatus }: { defaultMarketType: string; defaultStatus: string }) => {
  const [marketType, setMarketType] = useState(defaultMarketType === 'binary' ? 'binary' : 'grouped');
  const [status, setStatus] = useState(reviewShortLabelByStatus[defaultStatus] ? defaultStatus : 'pending');
  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap gap-3'>
        <Segmented
          legend='Market type'
          options={[
            { value: 'grouped', label: 'Grouped' },
            { value: 'binary', label: 'Binary' },
          ]}
          value={marketType}
          onChange={setMarketType}
        />
        <Segmented legend='Review status' options={STATUS_OPTIONS(reviewShortLabelByStatus)} value={status} onChange={setStatus} />
      </div>
      <ProfileMarketChangeStatusTab key={`${marketType}-${status}`} marketType={marketType} status={status} />
    </div>
  );
};

const ProfileMarketChangeStatusTab = ({ marketType, status }: { marketType: string; status: string }) => {
  const { token } = useAuth();
  const [amendments, setAmendments] = useState<MarketDescriptionAmendment[]>([]);
  const [answerOptions, setAnswerOptions] = useState<MarketGroupAnswerAddition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyAdditionId, setBusyAdditionId] = useState<number | null>(null);
  const [reasonById, setReasonById] = useState<Record<number, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [marketType, status, searchQuery]);

  useEffect(() => {
    let ignore = false;

    const loadChanges = async () => {
      setLoading(true);
      setError('');
      setSuccessMessage('');
      try {
        const amendmentData = await listMyMarketDescriptionAmendments({ token, status, limit: 200 });
        const rawAmendments = amendmentData.amendments || [];
        const filteredAmendments = rawAmendments.filter((amendment) => (
          marketType === 'grouped' ? isGroupedAmendment(amendment) : !isGroupedAmendment(amendment)
        ));

        let groupedAnswerOptions: MarketGroupAnswerAddition[] = [];
        if (marketType === 'grouped') {
          const answerOptionData = await listMarketGroupAnswerAdditionsForReview({
            token,
            status,
            limit: 200,
          });
          groupedAnswerOptions = answerOptionData.additions || [];
        }

        if (!ignore) {
          setAmendments(filteredAmendments);
          setAnswerOptions(groupedAnswerOptions);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load market changes.');
          setAmendments([]);
          setAnswerOptions([]);
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadChanges();
    return () => {
      ignore = true;
    };
  }, [marketType, status, token]);

  const updateReason = (additionId: number, reason: string) => {
    setReasonById((current) => ({
      ...current,
      [additionId]: reason,
    }));
  };

  const reviewAddition = async (addition: MarketGroupAnswerAddition, nextStatus: string) => {
    const reason = String(reasonById[addition.id] || '').trim();
    if (nextStatus === 'rejected' && !reason) {
      setError('A rejection reason is required.');
      return;
    }

    setBusyAdditionId(addition.id);
    setError('');
    setSuccessMessage('');
    try {
      await reviewMarketGroupAnswerAdditionForSteward({
        token,
        additionId: addition.id,
        status: nextStatus,
        reason,
        confirm: nextStatus === 'approved',
      });
      updateReason(addition.id, '');
      setAnswerOptions((current) => current.filter((item) => item.id !== addition.id));
      setSuccessMessage(`Answer option "${addition.answerLabel}" ${nextStatus}.`);
    } catch (err) {
      setError((err as Error).message || 'Unable to review grouped answer option.');
    } finally {
      setBusyAdditionId(null);
    }
  };

  const groupedChanges = useMemo(() => groupProfileMarketChanges({
    marketType,
    amendments,
    answerOptions,
  }), [marketType, amendments, answerOptions]);
  const visibleChanges = useMemo(
    () => filterMarketChanges(groupedChanges, searchQuery),
    [groupedChanges, searchQuery],
  );
  const pageInfo = pagedRows(visibleChanges, page);

  if (loading) {
    return <LoadingSpinner label='Loading market changes' />;
  }

  const emptyLabel = marketType === 'grouped' ? 'grouped market' : 'binary market';

  return (
    <div className='grid gap-4'>
      {error && <ErrorMessage message={error} />}
      {successMessage && <InlineAlert tone='success'>{successMessage}</InlineAlert>}
      {marketType === 'binary' && (
        <p className='text-body-sm text-fg-muted'>Binary markets only support description amendments. Their answers are fixed when the market is created.</p>
      )}
      <SearchField
        id={`profile-market-change-search-${marketType}-${status}`}
        label={`Search ${String(reviewShortLabelByStatus[status] || status).toLowerCase()} ${emptyLabel} changes`}
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder='Title, ID, amendment text, answer or user'
      />
      {groupedChanges.length === 0 ? (
        <EmptyNote>No {status} {emptyLabel} changes.</EmptyNote>
      ) : visibleChanges.length === 0 ? (
        <EmptyNote>No {status} {emptyLabel} changes match “{searchQuery}”.</EmptyNote>
      ) : (
        <>
          {pageInfo.rows.map((change) => (
            <ProfileMarketChangeCard
              key={change.key}
              change={change}
              status={status}
              reasonById={reasonById}
              busyAdditionId={busyAdditionId}
              onReasonChange={updateReason}
              onReviewAddition={reviewAddition}
            />
          ))}
          <ProfilePaginationControls label={`${reviewShortLabelByStatus[status] || status} ${emptyLabel} changes`} pageInfo={pageInfo} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

const ProfileMarketChangeCard = ({
  change,
  status,
  reasonById,
  busyAdditionId,
  onReasonChange,
  onReviewAddition,
}: ProfileMarketChangeCardProps) => {
  const isGrouped = change.marketType === 'grouped';
  const canReviewAnswerOptions = isGrouped && status === 'pending';

  return (
    <article className='panel space-y-5 p-4 sm:p-5'>
      <header className='space-y-1.5'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className={CHIP_CLASS.neutral}>{isGrouped ? 'Grouped market' : 'Binary market'}</span>
          <span className='font-mono text-caption text-fg-muted'>{isGrouped ? `Group ${change.groupId}` : `#${change.marketId}`}</span>
        </div>
        <h3 className='text-title-sm font-semibold text-fg wrap-anywhere'>
          <Link to={change.href} className='rounded-sm underline-offset-2 hover:underline'>
            {change.title}
          </Link>
        </h3>
      </header>

      <section className='space-y-3'>
        <h4 className='flex items-baseline gap-2 text-body-sm font-semibold text-fg'>
          Description amendments <span className='text-caption font-normal text-fg-muted tabular'>{change.amendments.length}</span>
        </h4>
        {change.amendments.length === 0 ? (
          <p className='text-body-sm text-fg-muted'>No {status} description amendments for this market.</p>
        ) : (
          change.amendments.map((amendment) => <ProfileDescriptionAmendmentCard key={amendmentRowKey(amendment)} amendment={amendment} status={status} />)
        )}
      </section>

      {isGrouped && (
        <section className='space-y-3'>
          <h4 className='flex items-baseline gap-2 text-body-sm font-semibold text-fg'>
            Answer options <span className='text-caption font-normal text-fg-muted tabular'>{change.answerOptions.length}</span>
          </h4>
          {change.answerOptions.length === 0 ? (
            <p className='text-body-sm text-fg-muted'>No {status} answer options for this grouped market.</p>
          ) : (
            change.answerOptions.map((addition) => {
              const reason = reasonById[addition.id] || '';
              const reasonId = `answer-reason-${addition.id}`;
              return (
                <article key={addition.id} className='space-y-3 rounded-2xl border border-border-subtle p-4'>
                  <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted'>
                    <span className={REVIEW_CHIP[addition.status] || CHIP_CLASS.neutral}>{sentence(addition.status)}</span>
                    <span>
                      Proposed by{' '}
                      <Link to={`/user/${addition.proposedBy}`} className='font-medium text-fg underline-offset-2 hover:underline'>
                        @{addition.proposedBy}
                      </Link>
                    </span>
                    <span>{formatTimestamp(addition.createdAt)}</span>
                  </div>
                  <div>
                    <p className='text-title-sm font-semibold text-fg wrap-anywhere'>{addition.answerLabel}</p>
                    <p className='text-caption text-fg-muted'>Costs {addition.additionCost} credits to add</p>
                  </div>
                  {addition.status === 'rejected' && addition.rejectionReason && <InlineAlert>Rejected: {addition.rejectionReason}</InlineAlert>}
                  {addition.status === 'approved' && (
                    <p className='text-body-sm text-fg-secondary'>
                      Approved by @{addition.reviewedBy || 'reviewer'}
                      {addition.reviewedAt ? `, ${formatTimestamp(addition.reviewedAt)}` : ''}.
                    </p>
                  )}
                  {canReviewAnswerOptions && (
                    <div className='space-y-3'>
                      <div>
                        <label htmlFor={reasonId} className='field-label'>
                          Decision reason <span className='font-normal text-fg-muted'>(required to reject)</span>
                        </label>
                        <textarea id={reasonId} value={reason} onChange={(event) => onReasonChange(addition.id, event.target.value)} rows={2} className='input' />
                      </div>
                      <div className='flex flex-wrap gap-2'>
                        <button type='button' disabled={busyAdditionId === addition.id} onClick={() => onReviewAddition(addition, 'approved')} className='btn btn-primary btn-sm'>
                          Approve answer
                        </button>
                        <button
                          type='button'
                          disabled={busyAdditionId === addition.id || !reason.trim()}
                          onClick={() => onReviewAddition(addition, 'rejected')}
                          className='btn btn-danger btn-sm'
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })
          )}
        </section>
      )}
    </article>
  );
};

const ProfileDescriptionAmendmentCard = ({ amendment, status }: { amendment: AmendmentRow; status: string }) => {
  const previousAmendments = Array.isArray(amendment.previousApprovedAmendments) ? amendment.previousApprovedAmendments : [];
  const childAmendments = Array.isArray(amendment.childAmendments) ? amendment.childAmendments : [amendment];

  return (
    <article className='space-y-3 rounded-2xl border border-border-subtle p-4'>
      <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted'>
        <span className={CHIP_CLASS.neutral}>Amendment {amendmentNumber(amendment.version)}</span>
        <span>Submitted by @{amendment.createdBy}</span>
        <span>{formatTimestamp(amendment.createdAt)}</span>
      </div>
      {isGroupedAmendment(amendment) && (
        <ul className='flex flex-wrap gap-1.5' aria-label='Applies to'>
          {childAmendments.map((child) => (
            <li key={child.id} className='chip chip-neutral max-w-full'>
              <span className='truncate'>{child.marketGroup?.answerLabel || `Market #${child.marketId}`}</span>
            </li>
          ))}
        </ul>
      )}
      <div className='rounded-md border-l-2 border-accent bg-surface-2 px-3 py-2'>
        <p className='mb-1 text-caption font-medium text-fg-secondary'>Proposed text</p>
        <MarkdownLite>{amendment.body}</MarkdownLite>
      </div>
      {amendment.submitReason && (
        <p className='text-body-sm text-fg-secondary'>
          <span className='font-medium text-fg'>Reason:</span> {amendment.submitReason}
        </p>
      )}
      {status === 'rejected' && amendment.rejectionReason && <InlineAlert>Rejected: {amendment.rejectionReason}</InlineAlert>}
      <details className='group'>
        <summary className='link inline-flex cursor-pointer list-none items-center gap-1 text-caption [&::-webkit-details-marker]:hidden'>
          <Icon name='chevronDown' size={14} className='transition-transform group-open:rotate-180' />
          Current description{previousAmendments.length > 0 ? ` and ${previousAmendments.length} earlier amendment${previousAmendments.length === 1 ? '' : 's'}` : ''}
        </summary>
        <div className='mt-2 space-y-2'>
          <p className='whitespace-pre-wrap text-body-sm text-fg-secondary wrap-anywhere'>{amendment.marketDescription || 'No market description was returned.'}</p>
          {previousAmendments.map((previous) => (
            <div key={previous.id || previous.version} className='rounded-md bg-surface-2 px-3 py-2'>
              <p className='mb-1 text-caption text-fg-muted'>
                Amendment {amendmentNumber(previous.version)} · approved by @{previous.approvedBy || 'admin'}
                {previous.approvedAt ? `, ${formatTimestamp(previous.approvedAt)}` : ''}
              </p>
              <MarkdownLite>{previous.body}</MarkdownLite>
            </div>
          ))}
        </div>
      </details>
    </article>
  );
};

const ProfileMarketLifecycleTab = ({ status }: { status: string }) => {
  const { token } = useAuth();
  const [markets, setMarkets] = useState<LifecycleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const [totalMarkets, setTotalMarkets] = useState(0);

  useEffect(() => {
    setPage(0);
  }, [status, searchQuery]);

  useEffect(() => {
    let ignore = false;

    const loadMarkets = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await listMyLifecycleMarkets({
          token,
          status,
          query: searchQuery,
          limit: PROFILE_PAGE_SIZE,
          offset: page * PROFILE_PAGE_SIZE,
        });
        if (!ignore) {
          const rows = groupLifecycleMarketRows(data.markets || []);
          setMarkets(rows);
          setTotalMarkets(Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load market queue.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    const timeoutId = window.setTimeout(loadMarkets, 300);
    return () => {
      ignore = true;
      window.clearTimeout(timeoutId);
    };
  }, [status, token, searchQuery, page]);

  const pageInfo = {
    currentPage: page,
    start: page * PROFILE_PAGE_SIZE,
    total: totalMarkets,
    rows: markets,
    hasPrevious: page > 0,
    hasNext: page * PROFILE_PAGE_SIZE + markets.length < totalMarkets,
  };

  return (
    <div className='grid gap-4'>
      {error && <ErrorMessage message={error} />}
      <SearchField
        id={`profile-market-search-${status}`}
        label='Search markets'
        value={searchQuery}
        onChange={(event) => setSearchQuery(event.target.value)}
        placeholder={`Search ${status} markets by title or description`}
        busy={loading}
      />
      {loading ? (
        <LoadingSpinner label='Loading markets' />
      ) : (
        <>
          <MarketLifecycleTable markets={pageInfo.rows} emptyMessage={`No ${status} markets.`} />
          <ProfilePaginationControls label={`${lifecycleShortLabelByStatus[status] || status} markets`} pageInfo={pageInfo} onPageChange={setPage} />
        </>
      )}
    </div>
  );
};

const Profile = () => {
  const { username } = useAuth();
  // useLocation is untyped (state: any); the cast names what Create passes. A direct visit has state null.
  const location = useLocation() as Location<ProfileLocationState | null>;
  // With usePrivateProfile set, the hook fetches the private profile, so userData is read as one below.
  const { userData, userLoading, userError } = useUserData(username, true);

  const defaultTab = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const tab = params.get('tab') || 'Proposed Markets';
    return LEGACY_ACCOUNT_TAB[tab] || tab;
  }, [location.search]);

  if (userLoading) {
    return <LoadingSpinner label='Loading profile' />;
  }

  if (userError) {
    return <ErrorMessage message={`Error loading user data: ${userError}`} />;
  }

  const proposedMarket = location.state?.proposedMarket;
  const marketCreationCost = location.state?.marketCreationCost;
  const isActiveModerator =
    String(userData?.usertype || '').toUpperCase() === 'MODERATOR' &&
    String((userData as PrivateProfile | null)?.moderatorStatus || '').toLowerCase() === 'active';
  const defaultMarketStatus = statusFromLegacyTab(defaultTab, lifecycleTabByStatus) || 'proposed';
  const accountDefaultTab = accountTabLabels.includes(defaultTab) ? defaultTab : 'Details';
  const defaultChangeStatus = statusFromLegacyTab(defaultTab, answerOptionTabByStatus) ||
    statusFromLegacyTab(defaultTab, amendmentTabByStatus) ||
    'pending';
  const resolvedDefaultTab = (() => {
    if (!isActiveModerator) {
      return 'Account';
    }
    if (statusFromLegacyTab(defaultTab, lifecycleTabByStatus)) {
      return 'Markets';
    }
    if (
      statusFromLegacyTab(defaultTab, amendmentTabByStatus) ||
      statusFromLegacyTab(defaultTab, answerOptionTabByStatus)
    ) {
      return 'Market changes';
    }
    if (accountTabLabels.includes(defaultTab)) {
      return 'Account';
    }
    return 'Markets';
  })();

  const profileTabs = [
    {
      label: 'Account',
      content: (
        <ProfileAccountTabs
          // The profile route is for signed-in players, whose profile has loaded by now.
          username={username!}
          userData={userData as PrivateProfile}
          defaultTab={accountDefaultTab}
        />
      ),
    },
    ...(isActiveModerator ? [
      {
        label: 'Markets',
        content: <ProfileMarketsTabs defaultStatus={defaultMarketStatus} />,
      },
      {
        label: 'Market changes',
        content: (
          <ProfileMarketChangesTabs
            defaultMarketType='grouped'
            defaultStatus={defaultChangeStatus}
          />
        ),
      },
    ] : []),
  ];

  return (
    <div className='min-w-0 space-y-6'>
      <ProfileHeader
        userData={userData}
        actions={
          <Link to={`/user/${username}`} className='btn btn-secondary btn-sm'>
            View public profile
          </Link>
        }
      />

      {isActiveModerator && proposedMarket && (
        <InlineAlert tone='success'>
          <span className='font-semibold'>Market proposed: {proposedMarket.questionTitle}.</span> It is awaiting admin review (#{proposedMarket.id}).
          {marketCreationCost !== undefined && marketCreationCost !== null && <> The proposal cost {marketCreationCost} credits.</>}
        </InlineAlert>
      )}

      {profileTabs.length > 1 ? (
        <SiteTabs tabs={profileTabs} defaultTab={resolvedDefaultTab} label='Profile sections' />
      ) : (
        profileTabs[0].content
      )}
    </div>
  );
};

export default Profile;
