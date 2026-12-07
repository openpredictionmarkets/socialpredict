import EmojiPickerInput from '../../components/inputs/EmojiPicker';
import { FormSection } from './FormSection';

interface QuestionSectionProps {
  title: string;
  description: string;
  onTitleChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
}

export const QuestionSection = ({ title, description, onTitleChange, onDescriptionChange }: QuestionSectionProps) => (
  <FormSection title='Question'>
    <div>
      <label htmlFor='market-question-title' className='field-label'>Title</label>
      <EmojiPickerInput
        id='market-question-title'
        type='text'
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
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
        onChange={(e) => onDescriptionChange(e.target.value)}
        placeholder='Explain exactly what counts as Yes, which sources decide it, and edge cases.'
        className='input min-h-32 resize-y'
      />
    </div>
  </FormSection>
);
