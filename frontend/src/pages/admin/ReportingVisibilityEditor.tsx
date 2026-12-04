import React, { useState } from 'react';
import { authenticatedApiRequest } from '../../api/httpClient';
import { useEditorDraft } from './useEditorDraft';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import { CHIP_CLASS } from '../../components/ui/Market';
import type { ReactNode } from 'react';
import type { ReportingVisibility } from '../../api/types';

interface ToggleCardProps {
  id: string;
  title: ReactNode;
  description: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

const adminMutationReasonMessages = {
  PASSWORD_CHANGE_REQUIRED: 'Your admin password must be changed before updating reporting visibility settings.',
  AUTHORIZATION_DENIED: 'Only admin users can update reporting visibility settings.',
  INVALID_TOKEN: 'Your session expired. Please log in again.',
};

const normalizeSettings = (data: Partial<ReportingVisibility> = {}) => ({
  systemMetricsPublic: data.systemMetricsPublic !== false,
  globalLeaderboardPublic: data.globalLeaderboardPublic !== false,
  updatedAt: data.updatedAt || '',
  version: data.version || 0,
});

function ToggleCard({ id, title, description, checked, onChange }: ToggleCardProps) {
  return (
    <label htmlFor={id} className='panel panel-pad flex cursor-pointer items-start justify-between gap-4 transition-colors duration-fast hover:border-border-strong'>
      <span className='min-w-0'>
        <span className='block text-body font-semibold text-fg'>{title}</span>
        <span className='mt-1 block text-body-sm text-fg-secondary'>{description}</span>
        <span className={`mt-3 ${checked ? CHIP_CLASS.yes : CHIP_CLASS.neutral}`}>{checked ? 'Visible to logged-out visitors' : 'Requires login'}</span>
      </span>
      <input id={id} type='checkbox' checked={checked} onChange={(event) => onChange(event.target.checked)} className='mt-1 h-5 w-5 shrink-0 cursor-pointer accent-accent' />
    </label>
  );
}

function ReportingVisibilityEditor() {
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [settings, setSettings, loading] = useEditorDraft({
    path: '/v0/content/reporting-visibility',
    fallbackMessage: 'Error loading reporting visibility settings',
    toDraft: normalizeSettings,
    initial: normalizeSettings(),
    setError,
  });

  const handleToggle = (field: 'systemMetricsPublic' | 'globalLeaderboardPublic', value: boolean) => {
    setSettings(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const data = await authenticatedApiRequest<ReportingVisibility>('/v0/admin/content/reporting-visibility', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
        reasonMessages: adminMutationReasonMessages,
        fallbackMessage: 'Failed to save reporting visibility settings',
      });
      setSettings(normalizeSettings(data));
      setMessage('Reporting visibility settings saved successfully.');
    } catch (err) {
      setError((err as Error).message || 'Error saving reporting visibility settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label='Loading reporting visibility settings' />;
  }

  return (
    <div className='max-w-4xl space-y-5'>
      <div>
        <h3 className='text-title-sm font-semibold text-fg'>Reporting visibility</h3>
        <p className='mt-1 max-w-prose text-body-sm text-fg-secondary'>
          Choose whether aggregate reporting pages are visible to logged-out visitors. User financial summaries remain login-only game transparency data.
        </p>
      </div>

      {message && <InlineAlert tone='success'>{message}</InlineAlert>}
      {error && <InlineAlert>{error}</InlineAlert>}

      <div className='space-y-3'>
        <ToggleCard
          id='reporting-system-metrics'
          title='System stats public'
          description='Allows logged-out visitors to view aggregate system metrics. Turn this off when stats should require a logged-in game account.'
          checked={settings.systemMetricsPublic}
          onChange={(value) => handleToggle('systemMetricsPublic', value)}
        />
        <ToggleCard
          id='reporting-global-leaderboard'
          title='Global leaderboard public'
          description='Allows logged-out visitors to view the global leaderboard. Turn this off when leaderboard transparency should be limited to logged-in users.'
          checked={settings.globalLeaderboardPublic}
          onChange={(value) => handleToggle('globalLeaderboardPublic', value)}
        />
      </div>

      <div className='flex justify-end'>
        <button type='button' onClick={handleSave} disabled={saving} className='btn btn-primary'>
          {saving ? 'Saving…' : 'Save visibility'}
        </button>
      </div>
    </div>
  );
}

export default ReportingVisibilityEditor;
