import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../helpers/AuthContent';
import { getEndofDayDateTime } from '../../components/utils/dateTimeTools/FormDateTimeTools';
import DatetimeSelector from '../../components/datetimeSelector/DatetimeSelector';
import EmojiPickerInput from '../../components/inputs/EmojiPicker';
import Icon from '../../components/ui/Icon';
import { Coin } from '../../components/ui/Market';
import { InlineAlert } from '../../components/trade/TradeFields';
import { useQueryClient } from '@tanstack/react-query';
import { invalidateAfterCreate } from '../../api/queryKeys';
import { apiRequest, authenticatedApiRequest } from '../../api/httpClient';
import { listMarketTags } from '../../api/marketTagsApi';
import { createMarketGroup } from '../../api/marketsApi';
import CreatePreview from '../../components/create/CreatePreview';
import type { FormEvent, ReactNode } from 'react';
import type { CreateMarketResponse, MarketGroup, MarketTag, Setup } from '../../api/types';

type MarketType = 'binary' | 'group';

interface MarketTypeOption {
  value: MarketType;
  title: string;
  detail: string;
}

interface FormSectionProps {
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}

const MARKET_TYPES: MarketTypeOption[] = [
  { value: 'binary', title: 'Yes / No', detail: 'One question with two outcomes.' },
  { value: 'group', title: 'Multiple choice', detail: 'Several answers, each traded as its own Yes / No market.' },
];

const TypeCard = ({ option, checked, onChange }: { option: MarketTypeOption; checked: boolean; onChange: (value: MarketType) => void }) => (
  <label
    className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3.5 transition-colors duration-fast has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-fg ${
      checked ? 'border-fg bg-surface-2' : 'border-border-subtle hover:border-border-strong'
    }`}
  >
    <input type='radio' name='market-type' value={option.value} checked={checked} onChange={() => onChange(option.value)} className='sr-only' />
    <span aria-hidden='true' className={`mt-1 h-3 w-3 shrink-0 rounded-full border-2 ${checked ? 'border-fg bg-fg' : 'border-border-strong'}`} />
    <span>
      <span className='block text-body-sm font-semibold text-fg'>{option.title}</span>
      <span className='block text-caption text-fg-muted'>{option.detail}</span>
    </span>
  </label>
);

const FormSection = ({ title, description, children, aside }: FormSectionProps) => (
  <section className='space-y-4 rounded-3xl border border-border-subtle bg-surface-1 p-5 sm:p-6'>
    <div className='flex flex-wrap items-baseline justify-between gap-2'>
      <div>
        <h2 className='section-title'>{title}</h2>
        {description && <p className='text-caption text-fg-muted'>{description}</p>}
      </div>
      {aside}
    </div>
    {children}
  </section>
);

function Create() {
  const [questionTitle, setQuestionTitle] = useState('');
  const [description, setDescription] = useState('');
  const [resolutionDateTime, setResolutionDateTime] = useState(
    getEndofDayDateTime()
  );
  const [yesLabel, setYesLabel] = useState('');
  const [noLabel, setNoLabel] = useState('');
  const [marketType, setMarketType] = useState<MarketType>('binary');
  const [answerLabels, setAnswerLabels] = useState(['', '']);
  const [autoApproveAnswerAdditions, setAutoApproveAnswerAdditions] = useState(false);
  const [error, setError] = useState('');
  const [createdMarket, setCreatedMarket] = useState<CreateMarketResponse | MarketGroup | null>(null);
  const [marketCreationCost, setMarketCreationCost] = useState<number | null>(null);
  const [multipleChoicePolicy, setMultipleChoicePolicy] = useState({
    addAnswerCost: 2,
    softAnswerReviewThreshold: 12,
    hardAnswerSafetyCap: 50,
  });
  const [marketTags, setMarketTags] = useState<MarketTag[]>([]);
  const [selectedTagSlugs, setSelectedTagSlugs] = useState<string[]>([]);
  const { username } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const createMarketReasonMessages = {
    USER_NOT_APPROVED: 'User does not have approval to create markets in moderator mode.',
    AUTHORIZATION_DENIED: 'You are not allowed to create this market.',
    INSUFFICIENT_BALANCE: 'You do not have enough credit to create this market.',
    VALIDATION_FAILED: 'Check the market fields and try again.',
    INVALID_REQUEST: 'Check the market fields and try again.',
  };

  useEffect(() => {
    let ignore = false;

    const loadSetup = async () => {
      try {
        const setup = await apiRequest<Setup>('/v0/setup');
        const cost = setup?.marketincentives?.createMarketCost;
        if (!ignore && cost !== undefined && cost !== null) {
          setMarketCreationCost(cost);
        }
        const groupPolicy = setup?.marketincentives?.multipleChoiceBinary;
        if (!ignore && groupPolicy) {
          setMultipleChoicePolicy((current) => ({
            ...current,
            ...groupPolicy,
          }));
        }
      } catch {
        // The backend still enforces cost; this call only improves the UI.
      }
    };

    loadSetup();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadTags = async () => {
      try {
        const data = await listMarketTags();
        if (!ignore) {
          setMarketTags(data.tags || []);
        }
      } catch {
        if (!ignore) {
          setMarketTags([]);
        }
      }
    };

    loadTags();
    return () => {
      ignore = true;
    };
  }, []);

  const toggleTagSlug = (slug: string) => {
    setSelectedTagSlugs((current) => {
      if (current.includes(slug)) {
        return current.filter((value) => value !== slug);
      }
      if (current.length >= 5) {
        setError('You can select up to five market tags.');
        return current;
      }
      setError('');
      return [...current, slug];
    });
  };

  const updateAnswerLabel = (index: number, value: string) => {
    setAnswerLabels((current) => current.map((label, labelIndex) => (
      labelIndex === index ? value : label
    )));
  };

  const addAnswerLabel = () => {
    setAnswerLabels((current) => {
      const hardCap = multipleChoicePolicy.hardAnswerSafetyCap || 50;
      if (current.length >= hardCap) {
        setError(`Multiple-choice market groups can have up to ${hardCap} answers.`);
        return current;
      }
      setError('');
      return [...current, ''];
    });
  };

  const removeAnswerLabel = (index: number) => {
    setAnswerLabels((current) => {
      if (current.length <= 2) {
        return current;
      }
      return current.filter((_, labelIndex) => labelIndex !== index);
    });
  };

  const validateAnswerLabels = () => {
    const trimmedLabels = answerLabels.map((label) => label.trim()).filter(Boolean);
    if (trimmedLabels.length < 2) {
      return { error: 'Add at least two answer options.', labels: [] };
    }
    const hardCap = multipleChoicePolicy.hardAnswerSafetyCap || 50;
    if (trimmedLabels.length > hardCap) {
      return { error: `Multiple-choice market groups can have up to ${hardCap} answers.`, labels: [] };
    }
    const seen = new Set();
    for (const label of trimmedLabels) {
      if (label.length > 160) {
        return { error: 'Answer labels must be 160 characters or fewer.', labels: [] };
      }
      const key = label.toLowerCase();
      if (seen.has(key)) {
        return { error: 'Answer labels must be unique.', labels: [] };
      }
      seen.add(key);
    }
    return { error: '', labels: trimmedLabels };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setCreatedMarket(null);

    const trimmedYesLabel = yesLabel.trim();
    const trimmedNoLabel = noLabel.trim();

    if (marketType === 'binary') {
      if (trimmedYesLabel && (trimmedYesLabel.length < 1 || trimmedYesLabel.length > 20)) {
        setError('Yes label must be between 1 and 20 characters');
        return;
      }

      if (trimmedNoLabel && (trimmedNoLabel.length < 1 || trimmedNoLabel.length > 20)) {
        setError('No label must be between 1 and 20 characters');
        return;
      }
    }

    let isoDateTime = resolutionDateTime;

    if (resolutionDateTime) {
      const dateTime = new Date(resolutionDateTime);
      if (!isNaN(dateTime.getTime())) {
        isoDateTime = dateTime.toISOString();
      } else {
        console.error('Invalid date-time value:', resolutionDateTime);
        setError('Invalid date-time value');
        return;
      }
    }

    try {
      if (marketType === 'group') {
        const validation = validateAnswerLabels();
        if (validation.error) {
          setError(validation.error);
          return;
        }

        const responseData = await createMarketGroup({
          questionTitle,
          description,
          resolutionDateTime: isoDateTime,
          answerLabels: validation.labels,
          tagSlugs: selectedTagSlugs,
          autoApproveAnswerAdditions,
        });

        invalidateAfterCreate(queryClient, { username });
        const firstChildMarketId = responseData?.answers?.[0]?.marketId;
        if (firstChildMarketId) {
          navigate(`/markets/${firstChildMarketId}`);
          return;
        }
        setCreatedMarket(responseData?.group || responseData);
        return;
      }

      const marketData = {
        questionTitle,
        description,
        outcomeType: 'BINARY',
        resolutionDateTime: isoDateTime,
        initialProbability: 0.5,
        creatorUsername: username,
        isResolved: false,
        utcOffset: new Date().getTimezoneOffset(),
        yesLabel: trimmedYesLabel || 'YES',
        noLabel: trimmedNoLabel || 'NO',
        tagSlugs: selectedTagSlugs,
      };

      const responseData = await authenticatedApiRequest<CreateMarketResponse>('/v0/markets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(marketData),
        reasonMessages: createMarketReasonMessages,
        fallbackMessage: 'Market creation failed. Please try again.',
      });

      invalidateAfterCreate(queryClient, { username });
      if (String(responseData.status || '').toLowerCase() === 'proposed') {
        const proposalCost = responseData.proposalCost ?? marketCreationCost;
        setCreatedMarket(responseData);
        navigate('/profile?tab=Proposed%20Markets', {
          state: {
            proposedMarket: responseData,
            marketCreationCost: proposalCost,
          },
        });
        return;
      }
      navigate(`/markets/${responseData.id}`);
    } catch (error) {
      console.error('Error during market creation:', error);
      setError((error as Error).message || 'Market creation failed. Please try again.');
    }
  };

  const hardCap = multipleChoicePolicy.hardAnswerSafetyCap || 50;

  return (
    <div className='mx-auto w-full max-w-6xl space-y-6'>
      <header className='max-w-2xl space-y-1'>
        <h1 className='page-title'>Create a market</h1>
        <p className='text-body text-fg-secondary'>Ask a question people can trade on. Make it specific enough that anyone can tell how it resolved.</p>
      </header>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start'>
      <form id='create-market-form' onSubmit={handleSubmit} className='min-w-0 space-y-4' noValidate>
        <FormSection title='Market type'>
          <fieldset>
            <legend className='sr-only'>Market type</legend>
            <div className='grid gap-3 sm:grid-cols-2'>
              {MARKET_TYPES.map((option) => (
                <TypeCard key={option.value} option={option} checked={marketType === option.value} onChange={setMarketType} />
              ))}
            </div>
          </fieldset>
        </FormSection>

        <FormSection title='Question'>
          <div>
            <label htmlFor='market-question-title' className='field-label'>Title</label>
            <EmojiPickerInput
              id='market-question-title'
              type='text'
              value={questionTitle}
              onChange={(e) => setQuestionTitle(e.target.value)}
              placeholder='Will … happen by …?'
              aria-describedby='market-question-title-hint'
              className='input'
            />
            <p id='market-question-title-hint' className='field-hint'>Phrase it as a question with a clear deadline.</p>
          </div>
          <div>
            <label htmlFor='market-description' className='field-label'>Resolution criteria</label>
            <EmojiPickerInput
              id='market-description'
              type='textarea'
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder='Explain exactly what counts as Yes, which sources decide it, and edge cases.'
              className='input min-h-32 resize-y'
            />
          </div>
        </FormSection>

        {marketType === 'binary' ? (
          <FormSection title='Outcome labels' description='Optional. Leave empty to use Yes and No.'>
            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label htmlFor='market-yes-label' className='field-label'>Yes label</label>
                <EmojiPickerInput
                  id='market-yes-label'
                  type='text'
                  value={yesLabel}
                  onChange={(e) => setYesLabel(e.target.value)}
                  placeholder='e.g. Bull, Win, Pass'
                  maxLength={20}
                  aria-describedby='market-yes-label-hint'
                  className='input'
                />
                <p id='market-yes-label-hint' className='field-hint'>Up to 20 characters</p>
              </div>
              <div>
                <label htmlFor='market-no-label' className='field-label'>No label</label>
                <EmojiPickerInput
                  id='market-no-label'
                  type='text'
                  value={noLabel}
                  onChange={(e) => setNoLabel(e.target.value)}
                  placeholder='e.g. Bear, Lose, Fail'
                  maxLength={20}
                  aria-describedby='market-no-label-hint'
                  className='input'
                />
                <p id='market-no-label-hint' className='field-hint'>Up to 20 characters</p>
              </div>
            </div>
            {(yesLabel.trim() || noLabel.trim()) && (
              <div className='flex flex-wrap items-center gap-2 text-caption text-fg-muted' aria-label='Outcome label preview'>
                Preview
                <span className='chip chip-yes'>{yesLabel.trim() || 'YES'}</span>
                <span className='chip chip-no'>{noLabel.trim() || 'NO'}</span>
              </div>
            )}
          </FormSection>
        ) : (
          <FormSection
            title='Answers'
            description='Each answer becomes its own Yes / No market on one shared page.'
            aside={<span className='text-caption text-fg-muted tabular'>{answerLabels.length} of {hardCap}</span>}
          >
            {answerLabels.length >= (multipleChoicePolicy.softAnswerReviewThreshold || 12) && (
              <InlineAlert tone='warning'>Long answer lists are harder to compare. Initial answers are still included in the proposal cost.</InlineAlert>
            )}
            <ol className='space-y-2'>
              {answerLabels.map((answerLabel, index) => (
                <li key={`answer-${index}`} className='flex items-center gap-2'>
                  <span aria-hidden='true' className='w-5 shrink-0 text-right text-caption text-fg-muted tabular'>{index + 1}</span>
                  <label htmlFor={`market-answer-label-${index}`} className='sr-only'>Answer {index + 1}</label>
                  <div className='min-w-0 flex-1'>
                    <EmojiPickerInput
                      id={`market-answer-label-${index}`}
                      type='text'
                      value={answerLabel}
                      onChange={(e) => updateAnswerLabel(index, e.target.value)}
                      placeholder={`Answer ${index + 1}`}
                      maxLength={160}
                      className='input'
                    />
                  </div>
                  <button
                    type='button'
                    onClick={() => removeAnswerLabel(index)}
                    disabled={answerLabels.length <= 2}
                    aria-label={`Remove answer ${index + 1}`}
                    className='btn btn-ghost h-10 w-10 shrink-0 p-0'
                  >
                    <Icon name='close' size={18} />
                  </button>
                </li>
              ))}
            </ol>
            <button type='button' onClick={addAnswerLabel} disabled={answerLabels.length >= hardCap} className='btn btn-secondary btn-sm'>
              <Icon name='plus' size={16} />
              Add answer
            </button>
            <div className='flex items-start justify-between gap-4 rounded-2xl border border-border-subtle px-4 py-3'>
              <div>
                <p id='auto-approve-label' className='text-body-sm font-medium text-fg'>Auto-approve later answers</p>
                <p className='text-caption text-fg-muted'>
                  On: active moderators can add answers straight away. Off: their answers wait for your approval. Later answers cost {multipleChoicePolicy.addAnswerCost ?? 0} credits each.
                </p>
              </div>
              <button
                type='button'
                role='switch'
                aria-checked={autoApproveAnswerAdditions}
                aria-labelledby='auto-approve-label'
                onClick={() => setAutoApproveAnswerAdditions((current) => !current)}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-fast ${
                  autoApproveAnswerAdditions ? 'border-yes bg-yes' : 'border-border-strong bg-surface-3'
                }`}
              >
                <span className={`inline-block h-5 w-5 rounded-full bg-canvas transition-transform duration-fast ${autoApproveAnswerAdditions ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>
          </FormSection>
        )}

        {marketTags.length > 0 && (
          <FormSection
            title='Tags'
            description='Pick up to five so people can find this market.'
            aside={<span className='text-caption text-fg-muted tabular'>{selectedTagSlugs.length} of 5</span>}
          >
            <div className='flex flex-wrap gap-2' role='group' aria-label='Tags'>
              {marketTags.map((tag) => {
                const selected = selectedTagSlugs.includes(tag.slug);
                return (
                  <button
                    key={tag.slug}
                    type='button'
                    aria-pressed={selected}
                    onClick={() => toggleTagSlug(tag.slug)}
                    disabled={!selected && selectedTagSlugs.length >= 5}
                    className={`inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border px-3 text-body-sm font-medium transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-40 ${
                      selected ? 'border-fg bg-fg text-canvas' : 'border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'
                    }`}
                  >
                    {selected && <Icon name='check' size={14} className='shrink-0' />}
                    <span className='truncate'>{tag.displayName || tag.slug}</span>
                  </button>
                );
              })}
            </div>
          </FormSection>
        )}

        <FormSection title='Closing time' description='Trading stops at this time, in your timezone. Resolve the market once the answer is known.'>
          <DatetimeSelector id='market-resolution-date-time' label='Closes at' value={resolutionDateTime} onChange={(e) => setResolutionDateTime(e.target.value)} />
        </FormSection>

      </form>

      <aside className='space-y-4 lg:sticky lg:top-[5.75rem]' aria-label='Preview and submit'>
        <div>
          <h2 className='mb-2 text-caption font-medium text-fg-muted'>Preview</h2>
          <CreatePreview
            marketType={marketType}
            title={questionTitle}
            yesLabel={yesLabel}
            noLabel={noLabel}
            answers={answerLabels}
            tag={marketTags.find((t) => t.slug === selectedTagSlugs[0])}
            closes={resolutionDateTime}
          />
        </div>

        {error && <InlineAlert>{error}</InlineAlert>}

        {createdMarket && (
          <InlineAlert tone='success'>
            <span className='font-semibold'>Proposal created: {createdMarket.questionTitle}</span> (#{createdMarket.id}, {createdMarket.status}). It is not tradable until an admin approves it.
          </InlineAlert>
        )}

        <div className='space-y-4 rounded-3xl border border-border-subtle bg-surface-1 p-5'>
          <div className='space-y-0.5'>
            <p className='flex items-center gap-1.5 text-body-sm font-semibold text-fg'>
              <Coin />
              {marketCreationCost === null ? 'Loading cost…' : `Costs ${marketCreationCost} credits`}
            </p>
            <p className='text-caption text-fg-muted'>
              Deducted when you submit and refunded if an admin rejects it.{marketType === 'group' ? ' Initial answers are included.' : ''}
            </p>
          </div>
          <button type='submit' form='create-market-form' className='btn btn-primary btn-lg w-full'>
            {marketType === 'group' ? 'Create market group' : 'Create market'}
          </button>
        </div>
      </aside>
      </div>
    </div>
  );
}

export default Create;
