import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { authenticatedApiRequest } from '../../api/httpClient';
import { queryKeys } from '../../api/queryKeys';
import { useEditorDraft } from './useEditorDraft';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import type { HomeContent } from '../../api/types';

type HomeDraft = Pick<HomeContent, 'title' | 'html' | 'version'>;

function HomeEditor() {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [content, setContent, loading] = useEditorDraft<HomeContent, HomeDraft>({
    path: '/v0/content/home',
    fallbackMessage: 'Failed to load content',
    toDraft: (homeContent) => ({ title: homeContent.title || '', html: homeContent.html || '', version: homeContent.version || 0 }),
    initial: { title: '', html: '', version: 0 },
    setError,
  });

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    setError('');

    try {
      const homeContent = await authenticatedApiRequest<HomeContent>('/v0/admin/content/home', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: content.title,
          format: 'html',
          html: content.html,
          version: content.version
        }),
        fallbackMessage: 'Failed to save content',
      });

      setContent(prev => ({
        ...prev,
        version: homeContent.version,
        html: homeContent.html
      }));
      setMessage('Content saved successfully!');
      queryClient.invalidateQueries({ queryKey: queryKeys.homeContent() });
    } catch (err) {
      setError((err as Error).message || 'Error saving content');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: 'title' | 'html', value: string) => {
    setContent(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (loading) {
    return <LoadingSpinner label='Loading homepage content' />;
  }

  return (
    <div className='max-w-4xl space-y-5'>
      <div>
        <h3 className='text-title-sm font-semibold text-fg'>Edit homepage</h3>
        <p className='mt-1 text-body-sm text-fg-secondary'>The title and HTML shown on the public home page. HTML is sanitized on save.</p>
      </div>

      {message && <InlineAlert tone='success'>{message}</InlineAlert>}
      {error && <InlineAlert>{error}</InlineAlert>}

      <div className='panel panel-pad space-y-5'>
        <div>
          <label htmlFor='home-title' className='field-label'>
            Title
          </label>
          <input
            id='home-title'
            type='text'
            value={content.title}
            onChange={(e) => handleInputChange('title', e.target.value)}
            className='input'
            placeholder='Homepage title'
          />
        </div>

        <div>
          <label htmlFor='home-html' className='field-label'>
            HTML content
          </label>
          <textarea
            id='home-html'
            value={content.html}
            onChange={(e) => handleInputChange('html', e.target.value)}
            rows={20}
            className='input font-mono text-caption'
            placeholder='Enter HTML content…'
          />
        </div>

        <div className='flex flex-wrap items-center justify-between gap-3'>
          <span className='text-caption text-fg-muted tabular'>Current version: {content.version}</span>
          <button type='button' onClick={handleSave} disabled={saving} className='btn btn-primary'>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      {content.html && (
        <section className='space-y-2'>
          <h4 className='text-body-sm font-semibold text-fg'>Preview</h4>
          <div className='cms-content panel panel-pad min-w-0 overflow-x-auto' dangerouslySetInnerHTML={{ __html: content.html }} />
        </section>
      )}
    </div>
  );
}

export default HomeEditor;
