import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../../helpers/AuthContent';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import { reviewMarketGroupAnswerAdditionForSteward } from '../../api/marketsApi';
import {
  EmptyNote,
  ErrorMessage,
  ProfilePaginationControls,
  SearchField,
} from './ProfileControls';
import { ProfileMarketChangeCard } from './ProfileMarketChangeCard';
import { filterMarketChanges, groupProfileMarketChanges } from './marketChanges';
import { useProfileMarketChanges } from './useProfileMarketChanges';
import { pagedRows } from './profileUtils';
import { reviewShortLabelByStatus } from './profileTabs';
import type { MarketGroupAnswerAddition } from '../../api/types';

export const ProfileMarketChangeStatusTab = ({ marketType, status }: { marketType: string; status: string }) => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const { amendments, answerOptions, loading, loadError, removeAnswerOption } = useProfileMarketChanges(marketType, status);
  const [actionError, setActionError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyAdditionId, setBusyAdditionId] = useState<number | null>(null);
  const [reasonById, setReasonById] = useState<Record<number, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(0);
  const error = actionError || loadError;

  useEffect(() => {
    setPage(0);
  }, [marketType, status, searchQuery]);

  const updateReason = (additionId: number, reason: string) => {
    setReasonById((current) => ({
      ...current,
      [additionId]: reason,
    }));
  };

  const reviewAddition = async (addition: MarketGroupAnswerAddition, nextStatus: string) => {
    const reason = String(reasonById[addition.id] || '').trim();
    if (nextStatus === 'rejected' && !reason) {
      setActionError('A rejection reason is required.');
      return;
    }

    setBusyAdditionId(addition.id);
    setActionError('');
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
      removeAnswerOption(addition.id);
      // The group page, its steward queue and the admin queues show this decision too.
      queryClient.invalidateQueries({ queryKey: queryKeys.group(addition.groupId) });
      queryClient.invalidateQueries({ queryKey: ['answer-additions'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'review'] });
      if (nextStatus === 'approved') queryClient.invalidateQueries({ queryKey: queryKeys.feeds() });
      setSuccessMessage(`Answer option "${addition.answerLabel}" ${nextStatus}.`);
    } catch (err) {
      setActionError((err as Error).message || 'Unable to review grouped answer option.');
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
