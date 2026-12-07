import React, { useEffect, useState } from 'react';
import MarkdownLite from '../markdown/MarkdownLite';
import Icon from '../ui/Icon';
import { useQueryClient } from '@tanstack/react-query';
import { markProposalQueuesStale } from '../../api/queryKeys';
import { InlineAlert } from '../trade/TradeFields';
import MarketGroupAnswerAdditionReviewQueue from './MarketGroupAnswerAdditionReviewQueue';
import { proposeMarketGroupAnswerAddition, updateMarketGroupAnswerAdditionSettings } from '../../api/marketsApi';
import { proposeMarketDescriptionAmendment } from '../../api/marketDescriptionAmendmentsApi';
import type { FormEvent, ReactNode } from 'react';

type Id = string | number;
type Token = string | null | undefined;

interface AnswerReviewProps {
  groupId: Id;
  token: Token;
  initialAutoApprove?: boolean;
  onChanged?: () => void;
}

interface AddAnswerFormProps {
  groupId: Id;
  token: Token;
  canManage: boolean;
  autoApprove?: boolean;
  cost: number;
  onAdded?: () => void;
}

export const ToolSection = ({ title, children, defaultOpen = false }: { title: ReactNode; children?: ReactNode; defaultOpen?: boolean }) => (
  <details className='group rounded-2xl border border-border-subtle' open={defaultOpen}>
    <summary className='flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-body-sm font-semibold text-fg [&::-webkit-details-marker]:hidden'>
      {title}
      <Icon name='chevron' size={18} className='shrink-0 text-fg-muted transition-transform duration-fast group-open:rotate-180' />
    </summary>
    <div className='space-y-4 border-t border-border-subtle px-4 py-4'>{children}</div>
  </details>
);

const Switch = ({ checked, onChange, disabled, label }: { checked: boolean; onChange: () => void; disabled?: boolean; label: string }) => (
  <button
    type='button'
    role='switch'
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    disabled={disabled}
    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-50 ${
      checked ? 'border-yes bg-yes' : 'border-border-strong bg-surface-3'
    }`}
  >
    <span className={`inline-block h-5 w-5 rounded-full bg-canvas transition-transform duration-fast ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
  </button>
);

export const AnswerReview = ({ groupId, token, initialAutoApprove, onChanged }: AnswerReviewProps) => {
  const [autoApprove, setAutoApprove] = useState(Boolean(initialAutoApprove));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setAutoApprove(Boolean(initialAutoApprove));
  }, [groupId, initialAutoApprove]);

  const toggle = async () => {
    const next = !autoApprove;
    setMessage('');
    setError('');
    setAutoApprove(next);
    setSaving(true);
    try {
      await updateMarketGroupAnswerAdditionSettings({ groupId, token, autoApproveAnswerAdditions: next });
      setMessage(next ? 'Incoming answer options will auto-approve.' : 'Incoming answer options now need your approval.');
      onChanged?.();
    } catch (err) {
      setAutoApprove(!next);
      setError((err as Error).message || 'Unable to update answer option policy.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ToolSection title='Answer option review'>
      <div className='flex items-start justify-between gap-4'>
        <div>
          <p className='text-body-sm font-medium text-fg'>Auto-approve new answers</p>
          <p className='text-caption text-fg-muted'>Honoured when admins let stewards choose. If admins require review, options wait for an admin.</p>
        </div>
        <Switch checked={autoApprove} onChange={toggle} disabled={saving} label='Auto-approve new answers' />
      </div>
      {message && <InlineAlert tone='success'>{message}</InlineAlert>}
      {error && <InlineAlert>{error}</InlineAlert>}
      <div className='space-y-2'>
        <p className='text-body-sm font-semibold text-fg'>Pending answer options</p>
        <MarketGroupAnswerAdditionReviewQueue token={token} groupId={groupId} status='pending' emptyMessage='No pending answer options.' onReviewed={onChanged} />
      </div>
    </ToolSection>
  );
};

export const AddAnswerForm = ({ groupId, token, canManage, autoApprove, cost, onAdded }: AddAnswerFormProps) => {
  const queryClient = useQueryClient();
  const [label, setLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = label.trim();
    if (!value) return;
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      const addition = await proposeMarketGroupAnswerAddition({ groupId, token, answerLabel: value });
      setLabel('');
      markProposalQueuesStale(queryClient);
      const status = String(addition?.status || '').toLowerCase();
      const name = addition?.answerLabel || value;
      setMessage(status === 'approved' ? `“${name}” added and published.` : `“${name}” submitted for steward review.`);
      if (status === 'approved' || canManage) onAdded?.();
    } catch (err) {
      setError((err as Error).message || 'Unable to propose answer option.');
    } finally {
      setSubmitting(false);
    }
  };

  const hint = canManage
    ? `Adds a new Yes/No answer to this market straight away. Costs ${cost} credits.`
    : autoApprove
      ? `May auto-approve if admin policy allows. Costs ${cost} credits if approved.`
      : `Sent to the steward for review. Costs ${cost} credits if approved.`;

  return (
    <ToolSection title={canManage ? 'Add an answer' : 'Propose an answer'}>
      <form onSubmit={submit} className='space-y-3'>
        {message && <InlineAlert tone='success'>{message}</InlineAlert>}
        {error && <InlineAlert>{error}</InlineAlert>}
        <div>
          <label htmlFor='new-answer-label' className='field-label'>
            Answer label
          </label>
          <div className='flex flex-col gap-2 sm:flex-row'>
            <input id='new-answer-label' type='text' value={label} onChange={(e) => setLabel(e.target.value)} maxLength={160} required aria-describedby='new-answer-hint' className='input min-w-0 flex-1' />
            <button type='submit' disabled={submitting || !label.trim()} className='btn btn-secondary'>
              {submitting ? 'Submitting…' : canManage ? 'Add answer' : 'Submit answer'}
            </button>
          </div>
          <p id='new-answer-hint' className='field-hint'>
            {hint}
          </p>
        </div>
      </form>
    </ToolSection>
  );
};

export const GroupAmendmentForm = ({ token, answers }: { token: Token; answers: Array<{ marketId: Id }> }) => {
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);
    try {
      await Promise.all(answers.map((answer) => proposeMarketDescriptionAmendment({ token, marketId: answer.marketId, body, submitReason: reason })));
      markProposalQueuesStale(queryClient);
      setBody('');
      setReason('');
      setMessage('Amendment submitted. An admin will review it before it applies to every answer.');
    } catch (err) {
      setError((err as Error).message || 'Unable to submit the amendment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ToolSection title='Propose a description amendment'>
      <form onSubmit={submit} className='space-y-4'>
        <p className='text-body-sm text-fg-secondary'>The same append-only clarification is added to every answer once an admin approves it.</p>
        {message && <InlineAlert tone='success'>{message}</InlineAlert>}
        {error && <InlineAlert>{error}</InlineAlert>}
        <div>
          <label htmlFor='group-amendment-body' className='field-label'>
            Amendment
          </label>
          <textarea id='group-amendment-body' value={body} onChange={(e) => setBody(e.target.value)} rows={5} maxLength={2000} required aria-describedby='group-amendment-hint' className='input' />
          <p id='group-amendment-hint' className='field-hint'>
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
          <label htmlFor='group-amendment-reason' className='field-label'>
            Reason for reviewers <span className='font-normal text-fg-muted'>(optional)</span>
          </label>
          <input id='group-amendment-reason' type='text' value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} className='input' />
        </div>
        <button type='submit' disabled={submitting || !body.trim()} className='btn btn-secondary'>
          {submitting ? 'Submitting…' : 'Submit for review'}
        </button>
      </form>
    </ToolSection>
  );
};
