import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../helpers/AuthContent';
import { getEndofDayDateTime } from '../../components/utils/dateTimeTools/FormDateTimeTools';
import DatetimeSelector from '../../components/datetimeSelector/DatetimeSelector';
import { InlineAlert } from '../../components/trade/TradeFields';
import { useQueryClient } from '@tanstack/react-query';
import { invalidateAfterCreate } from '../../api/queryKeys';
import { authenticatedApiRequest } from '../../api/httpClient';
import { createMarketGroup } from '../../api/marketsApi';
import CreatePreview from '../../components/create/CreatePreview';
import { AnswersSection } from './AnswersSection';
import { CreateCostCard } from './CreateCostCard';
import { FormSection } from './FormSection';
import { MarketTypeSection } from './MarketTypeSection';
import { OutcomeLabelsSection } from './OutcomeLabelsSection';
import { QuestionSection } from './QuestionSection';
import { TagsSection } from './TagsSection';
import { useCreateSetup } from './useCreateSetup';
import { validateAnswerLabels } from './validateAnswerLabels';
import type { FormEvent } from 'react';
import type { CreateMarketResponse, MarketGroup } from '../../api/types';
import type { MarketType } from './MarketTypeSection';

const createMarketReasonMessages = {
  USER_NOT_APPROVED: 'User does not have approval to create markets in moderator mode.',
  AUTHORIZATION_DENIED: 'You are not allowed to create this market.',
  INSUFFICIENT_BALANCE: 'You do not have enough credit to create this market.',
  VALIDATION_FAILED: 'Check the market fields and try again.',
  INVALID_REQUEST: 'Check the market fields and try again.',
};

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
  const { marketCreationCost, multipleChoicePolicy, marketTags } = useCreateSetup();
  const [selectedTagSlugs, setSelectedTagSlugs] = useState<string[]>([]);
  const { username } = useAuth();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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
        const validation = validateAnswerLabels(answerLabels, multipleChoicePolicy.hardAnswerSafetyCap || 50);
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
        <MarketTypeSection value={marketType} onChange={setMarketType} />

        <QuestionSection
          title={questionTitle}
          description={description}
          onTitleChange={setQuestionTitle}
          onDescriptionChange={setDescription}
        />

        {marketType === 'binary' ? (
          <OutcomeLabelsSection yesLabel={yesLabel} noLabel={noLabel} onYesLabelChange={setYesLabel} onNoLabelChange={setNoLabel} />
        ) : (
          <AnswersSection
            answers={answerLabels}
            hardCap={hardCap}
            softThreshold={multipleChoicePolicy.softAnswerReviewThreshold || 12}
            addAnswerCost={multipleChoicePolicy.addAnswerCost ?? 0}
            autoApprove={autoApproveAnswerAdditions}
            onAnswerChange={updateAnswerLabel}
            onAdd={addAnswerLabel}
            onRemove={removeAnswerLabel}
            onToggleAutoApprove={() => setAutoApproveAnswerAdditions((current) => !current)}
          />
        )}

        {marketTags.length > 0 && (
          <TagsSection tags={marketTags} selectedSlugs={selectedTagSlugs} onToggle={toggleTagSlug} />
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

        <CreateCostCard cost={marketCreationCost} marketType={marketType} />
      </aside>
      </div>
    </div>
  );
}

export default Create;
