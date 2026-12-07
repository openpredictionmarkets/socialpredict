import React, { useState } from 'react';
import { FormActions, FormError, useProfileSave } from './ProfileFieldForm';
import type { FormEvent } from 'react';

const DisplayNameSelector = ({ onSave, current = '' }: { onSave?: (displayName: string) => void; current?: string }) => {
  const [displayName, setDisplayName] = useState(current);
  const { saving, error, save } = useProfileSave('displayname', onSave);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save({ displayName }, displayName, displayName.trim() ? '' : 'Enter a display name.');
  };

  return (
    <form onSubmit={submit} className='space-y-4'>
      <FormError error={error} />
      <div>
        <label htmlFor='profile-displayname' className='field-label'>Display name</label>
        <input id='profile-displayname' type='text' value={displayName} onChange={(e) => setDisplayName(e.target.value)} className='input' autoComplete='nickname' autoFocus />
        <p className='field-hint'>Shown next to your username across the site.</p>
      </div>
      <FormActions saving={saving} label='Save display name' />
    </form>
  );
};

export default DisplayNameSelector;
