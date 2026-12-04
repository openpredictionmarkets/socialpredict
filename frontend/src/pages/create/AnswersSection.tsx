import EmojiPickerInput from '../../components/inputs/EmojiPicker';
import Icon from '../../components/ui/Icon';
import { InlineAlert } from '../../components/trade/TradeFields';
import { FormSection } from './FormSection';

interface AnswersSectionProps {
  answers: string[];
  hardCap: number;
  softThreshold: number;
  addAnswerCost: number;
  autoApprove: boolean;
  onAnswerChange: (index: number, value: string) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  onToggleAutoApprove: () => void;
}

export const AnswersSection = ({
  answers,
  hardCap,
  softThreshold,
  addAnswerCost,
  autoApprove,
  onAnswerChange,
  onAdd,
  onRemove,
  onToggleAutoApprove,
}: AnswersSectionProps) => (
  <FormSection
    title='Answers'
    description='Each answer becomes its own Yes / No market on one shared page.'
    aside={<span className='text-caption text-fg-muted tabular'>{answers.length} of {hardCap}</span>}
  >
    {answers.length >= softThreshold && (
      <InlineAlert tone='warning'>Long answer lists are harder to compare. Initial answers are still included in the proposal cost.</InlineAlert>
    )}
    <ol className='space-y-2'>
      {answers.map((answerLabel, index) => (
        <li key={`answer-${index}`} className='flex items-center gap-2'>
          <span aria-hidden='true' className='w-5 shrink-0 text-right text-caption text-fg-muted tabular'>{index + 1}</span>
          <label htmlFor={`market-answer-label-${index}`} className='sr-only'>Answer {index + 1}</label>
          <div className='min-w-0 flex-1'>
            <EmojiPickerInput
              id={`market-answer-label-${index}`}
              type='text'
              value={answerLabel}
              onChange={(e) => onAnswerChange(index, e.target.value)}
              placeholder={`Answer ${index + 1}`}
              maxLength={160}
              className='input'
            />
          </div>
          <button
            type='button'
            onClick={() => onRemove(index)}
            disabled={answers.length <= 2}
            aria-label={`Remove answer ${index + 1}`}
            className='btn btn-ghost h-10 w-10 shrink-0 p-0'
          >
            <Icon name='close' size={18} />
          </button>
        </li>
      ))}
    </ol>
    <button type='button' onClick={onAdd} disabled={answers.length >= hardCap} className='btn btn-secondary btn-sm'>
      <Icon name='plus' size={16} />
      Add answer
    </button>
    <div className='flex items-start justify-between gap-4 rounded-2xl border border-border-subtle px-4 py-3'>
      <div>
        <p id='auto-approve-label' className='text-body-sm font-medium text-fg'>Auto-approve later answers</p>
        <p className='text-caption text-fg-muted'>
          On: active moderators can add answers straight away. Off: their answers wait for your approval. Later answers cost {addAnswerCost} credits each.
        </p>
      </div>
      <button
        type='button'
        role='switch'
        aria-checked={autoApprove}
        aria-labelledby='auto-approve-label'
        onClick={onToggleAutoApprove}
        className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors duration-fast ${
          autoApprove ? 'border-yes bg-yes' : 'border-border-strong bg-surface-3'
        }`}
      >
        <span className={`inline-block h-5 w-5 rounded-full bg-canvas transition-transform duration-fast ${autoApprove ? 'translate-x-6' : 'translate-x-1'}`} />
      </button>
    </div>
  </FormSection>
);
