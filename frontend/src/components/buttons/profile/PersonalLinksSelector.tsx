import React, { useEffect, useState } from 'react';
import { FormActions, FormError, useProfileSave } from './ProfileFieldForm';
import type { FormEvent } from 'react';

export type PersonalLinks = Record<string, string>;

const KEYS = ['personalLink1', 'personalLink2', 'personalLink3', 'personalLink4'];
const fromInitial = (initialLinks: Partial<PersonalLinks> | null | undefined): PersonalLinks => Object.fromEntries(KEYS.map((key) => [key, initialLinks?.[key] || '']));

const PersonalLinksSelector = ({ onSave, initialLinks }: { onSave?: (links: PersonalLinks) => void; initialLinks?: Partial<PersonalLinks> | null }) => {
  const [links, setLinks] = useState(() => fromInitial(initialLinks));
  const { saving, error, save } = useProfileSave('links', onSave);

  useEffect(() => {
    setLinks(fromInitial(initialLinks));
  }, [initialLinks]);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    save(links, links);
  };

  return (
    <form onSubmit={submit} className='space-y-4'>
      <FormError error={error} />
      <fieldset className='space-y-3'>
        <legend className='field-label'>Links</legend>
        {KEYS.map((key, index) => (
          <div key={key}>
            <label htmlFor={`profile-${key}`} className='sr-only'>Link {index + 1}</label>
            <input
              id={`profile-${key}`}
              type='text'
              inputMode='url'
              autoComplete='url'
              value={links[key]}
              onChange={(e) => setLinks({ ...links, [key]: e.target.value })}
              placeholder='https://'
              className='input'
            />
          </div>
        ))}
        <p className='field-hint'>Up to four. Leave a field empty to remove it.</p>
      </fieldset>
      <FormActions saving={saving} label='Save links' />
    </form>
  );
};

export default PersonalLinksSelector;
