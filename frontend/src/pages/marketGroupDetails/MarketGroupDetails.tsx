import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useParams } from 'react-router';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { CHIP_CLASS } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { EmptyState } from '../../components/markets/MarketList';
import { getMarketGroupDetails } from '../../api/marketsApi';
import type { MarketGroup, MarketGroupDetails as GroupDetails } from '../../api/types';

function MarketGroupDetails() {
  // Only mounted on /markets/group/:groupId, so the param is always present (v7 types it string | undefined).
  const { groupId } = useParams() as { groupId: string };
  const { search } = useLocation();
  const [groupData, setGroupData] = useState<GroupDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;

    const loadGroup = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMarketGroupDetails(groupId);
        if (!ignore) {
          setGroupData(data);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Failed to load market group.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadGroup();
    return () => {
      ignore = true;
    };
  }, [groupId]);

  if (loading) {
    return <LoadingSpinner label='Loading market' />;
  }

  if (error) {
    return <InlineAlert>{error}</InlineAlert>;
  }

  const group: Partial<MarketGroup> = groupData?.group || {};
  const answers = [...(groupData?.answers || [])].sort((left, right) => left.displayOrder - right.displayOrder);
  const wanted = Number(new URLSearchParams(search).get('answer'));
  const targetMarketId = answers.find((a) => Number(a.marketId) === wanted)?.marketId || answers[0]?.marketId;

  // The group page lives on a child market's URL; the query carries the answer and side picked on a card.
  if (targetMarketId) {
    return <Navigate replace to={`/markets/${targetMarketId}${search}`} />;
  }

  const status = String(group.lifecycleStatus || group.status || 'unknown');

  // Groups with answers redirect above, so this only renders for an empty group.
  return (
    <div className='mx-auto max-w-3xl space-y-6'>
      <header className='space-y-3'>
        <div className='flex flex-wrap items-center gap-2'>
          <span className={CHIP_CLASS.neutral}>Multiple choice</span>
          <span className={CHIP_CLASS.neutral}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
        </div>
        <h1 className='page-title wrap-anywhere'>{group.questionTitle}</h1>
        {group.description && <p className='max-w-prose whitespace-pre-wrap text-body text-fg-secondary'>{group.description}</p>}
        <p className='text-body-sm text-fg-muted'>
          Created by{' '}
          <Link to={`/user/${group.creatorUsername}`} className='font-medium text-fg underline-offset-2 hover:underline'>
            @{group.creatorUsername}
          </Link>
          {group.proposalCost ? ` · ${group.proposalCost} credit proposal` : ''}
        </p>
      </header>
      <EmptyState
        title='No answers yet'
        action={
          <Link to='/markets' className='btn btn-secondary'>
            Browse markets
          </Link>
        }
      >
        This market has no answers to trade. Each answer becomes its own Yes / No market once it is added.
      </EmptyState>
    </div>
  );
}

export default MarketGroupDetails;
