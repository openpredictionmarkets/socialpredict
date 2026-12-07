import EmojiPickerInput from '../../components/inputs/EmojiPicker';
import { FormSection } from './FormSection';

interface OutcomeLabelsSectionProps {
  yesLabel: string;
  noLabel: string;
  onYesLabelChange: (value: string) => void;
  onNoLabelChange: (value: string) => void;
}

export const OutcomeLabelsSection = ({ yesLabel, noLabel, onYesLabelChange, onNoLabelChange }: OutcomeLabelsSectionProps) => (
  <FormSection title='Outcome labels' description='Optional. Leave empty to use Yes and No.'>
    <div className='grid gap-4 sm:grid-cols-2'>
      <div>
        <label htmlFor='market-yes-label' className='field-label'>Yes label</label>
        <EmojiPickerInput
          id='market-yes-label'
          type='text'
          value={yesLabel}
          onChange={(e) => onYesLabelChange(e.target.value)}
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
          onChange={(e) => onNoLabelChange(e.target.value)}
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
);
