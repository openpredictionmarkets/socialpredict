import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../api/queryKeys';
import { useAuth } from '../../../helpers/AuthContent';
import { API_URL } from '../../../config';
import { InlineAlert } from '../../trade/TradeFields';

// Shared save flow for the single-field profile edits: posts { [bodyKey]: value } and reports back.
export const saveProfileField = async (path, body) => {
  const token = localStorage.getItem('token');
  if (!token) throw new Error('You are logged out. Log in again to edit your profile.');
  const response = await fetch(`${API_URL}/v0/profilechange/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Could not save. Try again.');
  return response.json().catch(() => null);
};

export const useProfileSave = (path, onSave) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();
  const { username } = useAuth();
  const save = async (body, savedValue, emptyMessage) => {
    setError('');
    if (emptyMessage) {
      setError(emptyMessage);
      return;
    }
    setSaving(true);
    try {
      await saveProfileField(path, body);
      // The profile banner and public profile read cached user queries.
      queryClient.invalidateQueries({ queryKey: queryKeys.user(username) });
      onSave?.(savedValue);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };
  return { saving, error, save };
};

export const FormActions = ({ saving, label = 'Save' }) => (
  <div className='flex justify-end pt-1'>
    <button type='submit' className='btn btn-primary' disabled={saving}>
      {saving ? 'Saving…' : label}
    </button>
  </div>
);

export const FormError = ({ error }) => (error ? <InlineAlert>{error}</InlineAlert> : null);
