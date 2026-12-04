import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../loaders/LoadingSpinner';
import { CHIP_CLASS } from '../ui/Market';
import { InlineAlert } from '../trade/TradeFields';
import {
  listMarketGroupAnswerAdditionsForReview,
  reviewMarketGroupAnswerAdditionForSteward,
} from '../../api/marketsApi';
import type { ApiError, MarketGroup, MarketGroupAnswerAddition } from '../../api/types';

interface ReviewQueueProps {
  token?: string | null;
  groupId?: string | number;
  status?: string;
  emptyMessage?: string;
  onReviewed?: () => void;
}

const statusLabel = (status: string | null | undefined) => String(status || 'pending').toLowerCase();
const rateLimitRetryDelayMs = 1200;
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const isRateLimitError = (err: ApiError | null | undefined) => err?.status === 429 || err?.reason === 'RATE_LIMITED';

const withRateLimitRetry = async <T,>(request: () => Promise<T>): Promise<T> => {
  try {
    return await request();
  } catch (err) {
    if (!isRateLimitError(err as ApiError)) {
      throw err;
    }
    await wait(rateLimitRetryDelayMs);
    return request();
  }
};

export default function MarketGroupAnswerAdditionReviewQueue({
  token,
  groupId = '',
  status = 'pending',
  emptyMessage = '',
  onReviewed,
}: ReviewQueueProps) {
  const [additions, setAdditions] = useState<MarketGroupAnswerAddition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [busyAdditionId, setBusyAdditionId] = useState<number | null>(null);
  const [reasonById, setReasonById] = useState<Record<number, string>>({});
  const normalizedStatus = statusLabel(status);
  const canReview = normalizedStatus === 'pending';

  const loadAdditions = async () => {
    if (!token) {
      setAdditions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await withRateLimitRetry(() => listMarketGroupAnswerAdditionsForReview({
        groupId,
        token,
        status: normalizedStatus,
        limit: 100,
      }));
      setAdditions(data.additions || []);
    } catch (err) {
      setError((err as Error).message || 'Unable to load grouped answer options.');
      setAdditions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdditions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId, normalizedStatus, token]);

  const updateReason = (additionId: number, reason: string) => {
    setReasonById((current) => ({
      ...current,
      [additionId]: reason,
    }));
  };

  const reviewAddition = async (addition: MarketGroupAnswerAddition, nextStatus: 'approved' | 'rejected') => {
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
      setSuccessMessage(`Answer option "${addition.answerLabel}" ${nextStatus}.`);
      await loadAdditions();
      if (onReviewed) {
        onReviewed();
      }
    } catch (err) {
      setError((err as Error).message || 'Unable to review grouped answer option.');
    } finally {
      setBusyAdditionId(null);
    }
  };

  if (loading) {
    return <LoadingSpinner label='Loading answer options' />;
  }

  const statusChip = (value: string) => {
    const v = statusLabel(value);
    if (v === 'approved') return CHIP_CLASS.yes;
    if (v === 'rejected') return CHIP_CLASS.no;
    return CHIP_CLASS.warning;
  };

  return (
    <div className='grid min-w-0 grid-cols-1 gap-3'>
      {error && <InlineAlert>{error}</InlineAlert>}
      {successMessage && <InlineAlert tone='success'>{successMessage}</InlineAlert>}
      {additions.length === 0 && (
        <p className='rounded-md border border-dashed border-border-strong p-6 text-center text-body-sm text-fg-muted'>
          {emptyMessage || `No ${normalizedStatus} answer options found.`}
        </p>
      )}
      {additions.map((addition) => {
        const group: Partial<MarketGroup> = addition.marketGroup || {};
        const marketHref = addition.marketId
          ? `/markets/${addition.marketId}`
          : (group.id ? `/markets/group/${group.id}` : '#');
        const reason = reasonById[addition.id] || '';
        const reasonId = `answer-addition-reason-${addition.id}`;
        return (
          <article key={addition.id} className='panel panel-pad grid min-w-0 gap-3'>
            <div className='flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-fg-muted'>
              <span className={CHIP_CLASS.neutral}>Group #{addition.groupId}</span>
              <span className={`${statusChip(addition.status)} capitalize`}>{statusLabel(addition.status)}</span>
              <span>
                Proposed by{' '}
                <Link to={`/user/${addition.proposedBy}`} className='font-medium text-fg-secondary hover:text-fg hover:underline'>
                  @{addition.proposedBy}
                </Link>
              </span>
              {addition.createdAt && <time dateTime={addition.createdAt}>{new Date(addition.createdAt).toLocaleString()}</time>}
            </div>
            <div className='grid gap-2'>
              <Link to={marketHref} className='text-body font-semibold text-fg underline-offset-2 wrap-anywhere hover:underline'>
                {group.questionTitle || addition.groupTitle || `Grouped market #${addition.groupId}`}
              </Link>
              <div className='rounded-md bg-surface-2 p-3'>
                <p className='text-caption text-fg-muted'>Answer option</p>
                <p className='mt-0.5 text-title-sm font-semibold text-fg wrap-anywhere'>{addition.answerLabel}</p>
                <p className='mt-1 text-caption text-fg-secondary tabular'>Add-answer cost: {addition.additionCost} credits</p>
              </div>
            </div>
            {addition.status === 'rejected' && addition.rejectionReason && (
              <InlineAlert tone='error' role='note'>Rejection reason: {addition.rejectionReason}</InlineAlert>
            )}
            {addition.status === 'approved' && (
              <InlineAlert tone='success' role='note'>
                Approved by @{addition.reviewedBy || 'reviewer'}{addition.reviewedAt ? ` at ${new Date(addition.reviewedAt).toLocaleString()}` : ''}.
              </InlineAlert>
            )}
            {canReview && (
              <div className='grid gap-2'>
                <label htmlFor={reasonId} className='sr-only'>Decision reason</label>
                <textarea
                  id={reasonId}
                  value={reason}
                  onChange={(event) => updateReason(addition.id, event.target.value)}
                  rows={2}
                  placeholder='Decision reason required for rejection'
                  className='input'
                />
                <div className='flex flex-wrap gap-2'>
                  <button
                    type='button'
                    disabled={busyAdditionId === addition.id}
                    onClick={() => reviewAddition(addition, 'approved')}
                    className='btn btn-sm btn-yes'
                  >
                    Approve answer
                  </button>
                  <button
                    type='button'
                    disabled={busyAdditionId === addition.id || !reason.trim()}
                    onClick={() => reviewAddition(addition, 'rejected')}
                    className='btn btn-sm btn-danger'
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
