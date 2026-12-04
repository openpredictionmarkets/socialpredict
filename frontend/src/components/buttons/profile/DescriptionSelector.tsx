import React, { useState } from 'react';
import { FormActions, FormError, useProfileSave } from './ProfileFieldForm';
import type { FormEvent } from 'react';

const DescriptionSelector = ({ onSave, current = '' }: { onSave?: (description: string) => void; current?: string }) => {
  const [description, setDescription] = useState(current);
  const { saving, error, save } = useProfileSave('description', onSave);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save({ description }, description, description.trim() ? '' : 'Enter a description.');
  };

  return (
    <form onSubmit={submit} className='space-y-4'>
      <FormError error={error} />
      <div>
        <label htmlFor='profile-description' className='field-label'>Bio</label>
        <textarea id='profile-description' rows={4} value={description} onChange={(e) => setDescription(e.target.value)} className='input' autoFocus />
      </div>
      <FormActions saving={saving} label='Save bio' />
    </form>
  );
};

export default DescriptionSelector;
