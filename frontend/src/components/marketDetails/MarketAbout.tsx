import React, { useState } from 'react';
import MarkdownLite from '../markdown/MarkdownLite';
import Icon from '../ui/Icon';
import { InlineAlert } from '../trade/TradeFields';
import { useQueryClient } from '@tanstack/react-query';
import { markProposalQueuesStale } from '../../api/queryKeys';
import { proposeMarketDescriptionAmendment } from '../../api/marketDescriptionAmendmentsApi';
import { formatDateTime } from '../../utils/format';
import type { FormEvent } from 'react';
import type { MarketDescriptionAmendment } from '../../api/types';

type Token = string | null | undefined;

interface MarketAboutProps {
  description?: string;
  // Grouped markets pass amendments collapsed across answers, keyed by a string id.
  amendments?: Array<Pick<MarketDescriptionAmendment, 'body' | 'createdBy'> & { approvedAt?: string | null; id?: number | string | null; version?: number }>;
  canAmend?: boolean;
  token?: Token;
  marketId?: string | number;
}

const LONG_DESCRIPTION = 420;

const AmendmentForm = ({ token, marketId }: { token: Token; marketId: string | number }) => {
  const [body, setBody] = useState('');
  const [reason, setReason] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      await proposeMarketDescriptionAmendment({ token, marketId, body, submitReason: reason });
      markProposalQueuesStale(queryClient);
      setBody('');
      setReason('');
      setMessage('Amendment submitted. An admin will review it before it becomes part of the contract.');
    } catch (err) {
      setError((err as Error).message || 'The amendment could not be submitted.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <details className='group rounded-2xl border border-border-subtle'>
      <summary className='flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-body-sm font-semibold text-fg [&::-webkit-details-marker]:hidden'>
        Propose a description amendment
        <Icon name='chevron' size={18} className='shrink-0 text-fg-muted transition-transform duration-fast group-open:rotate-180' />
      </summary>
      <form onSubmit={submit} className='space-y-4 border-t border-border-subtle px-4 py-4'>
        <p className='text-body-sm text-fg-secondary'>
          Titles can’t change. Amendments are appended to the description, versioned, and need admin approval before they become public contract text.
        </p>
        {message && <InlineAlert tone='success'>{message}</InlineAlert>}
        {error && <InlineAlert>{error}</InlineAlert>}
        <div>
          <label htmlFor='amendment-body' className='field-label'>
            Amendment
          </label>
          <textarea
            id='amendment-body'
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={5}
            maxLength={2000}
            required
            aria-describedby='amendment-body-hint'
            className='input'
          />
          <p id='amendment-body-hint' className='field-hint'>
            Supports bold, italic, inline code, links, lists and quotes. HTML is not allowed. {2000 - body.length} characters left.
          </p>
        </div>
        {body && (
          <div className='rounded-md bg-surface-2 px-3 py-2'>
            <p className='eyebrow mb-1'>Preview</p>
            <MarkdownLite>{body}</MarkdownLite>
          </div>
        )}
        <div>
          <label htmlFor='amendment-reason' className='field-label'>
            Reason for reviewers <span className='font-normal text-fg-muted'>(optional)</span>
          </label>
          <input id='amendment-reason' type='text' value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className='input' />
        </div>
        <button type='submit' disabled={submitting || !body.trim()} className='btn btn-secondary'>
          {submitting ? 'Submitting…' : 'Submit for review'}
        </button>
      </form>
    </details>
  );
};

const MarketAbout = ({ description = '', amendments = [], canAmend, token, marketId }: MarketAboutProps) => {
  const text = description.trim();
  const [expanded, setExpanded] = useState(text.length <= LONG_DESCRIPTION);

  return (
    <section aria-labelledby='about-heading' className='space-y-4'>
      <h2 id='about-heading' className='section-title'>
        Resolution criteria
      </h2>
      {text ? (
        <div>
          <p className={`max-w-prose whitespace-pre-wrap text-body text-fg-secondary wrap-anywhere ${expanded ? '' : 'line-clamp-5'}`}>{text}</p>
          {text.length > LONG_DESCRIPTION && (
            <button type='button' onClick={() => setExpanded((v) => !v)} className='link mt-2 inline-flex min-h-6 items-center text-body-sm' aria-expanded={expanded}>
              {expanded ? 'Show less' : 'Show full description'}
            </button>
          )}
        </div>
      ) : (
        <p className='text-body-sm text-fg-muted'>No description provided.</p>
      )}
      {amendments.length > 0 && (
        <ol className='space-y-3'>
          {amendments.map((amendment, index) => (
            <li key={amendment.id || amendment.version} className='rounded-md border-l-2 border-info bg-surface-2 px-4 py-3'>
              <p className='mb-1.5 text-caption text-fg-muted'>
                <span className='font-semibold text-fg-secondary'>Amendment {index + 1}</span> · by @{amendment.createdBy}
                {amendment.approvedAt && <> · approved {formatDateTime(amendment.approvedAt)}</>}
              </p>
              <MarkdownLite className='text-body-sm text-fg-secondary'>{amendment.body}</MarkdownLite>
            </li>
          ))}
        </ol>
      )}
      {// Callers that allow amending pass the market id.
      canAmend && <AmendmentForm token={token} marketId={marketId!} />}
    </section>
  );
};

export default MarketAbout;
