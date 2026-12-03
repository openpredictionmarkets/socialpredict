import React, { useState } from 'react';
import EmojiPickerInput from '../../inputs/EmojiPicker';
import { FormActions, FormError, useProfileSave } from './ProfileFieldForm';

const EmojiSelector = ({ currentEmoji = '', onSave }) => {
  const [selectedEmoji, setSelectedEmoji] = useState(currentEmoji || '');
  const { saving, error, save } = useProfileSave('emoji', onSave);

  const submit = (e) => {
    e.preventDefault();
    const emoji = selectedEmoji.trim();
    save({ emoji }, emoji, emoji ? '' : 'Choose an emoji.');
  };

  return (
    <form onSubmit={submit} className='space-y-4'>
      <FormError error={error} />
      <div>
        <label htmlFor='profile-emoji' className='field-label'>Avatar emoji</label>
        <EmojiPickerInput
          id='profile-emoji'
          type='text'
          value={selectedEmoji}
          onChange={(event) => setSelectedEmoji(event.target.value)}
          placeholder='Choose an emoji'
          maxLength={20}
          replaceValueOnEmojiSelect
          className='input'
        />
        <p className='field-hint'>Use the picker or paste any emoji.</p>
      </div>
      <FormActions saving={saving} label='Save emoji' />
    </form>
  );
};

export default EmojiSelector;
