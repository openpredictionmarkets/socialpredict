import React, { useMemo, useState } from 'react';
import { authenticatedApiRequest } from '../../api/httpClient';
import { useEditorDraft } from './useEditorDraft';
import { API_URL } from '../../config';
import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { InlineAlert } from '../../components/trade/TradeFields';
import type { ChangeEvent } from 'react';
import type { SocialShareSettings } from '../../api/types';

const descriptionGuidance = 'Aim for 110-160 characters. The backend allows up to 220 characters.';
const imageGuidance = 'Upload a PNG, JPEG, or WebP up to 5 MB. Recommended dimensions are 1200x630px.';
const hostedImageGuidance = 'For high-traffic deployments, use a hosted image URL/CDN so social crawlers do not add avoidable load to this server.';
const adminMutationReasonMessages = {
  PASSWORD_CHANGE_REQUIRED: 'Your admin password must be changed before updating CMS social share settings.',
  AUTHORIZATION_DENIED: 'Only admin users can update CMS social share settings.',
  INVALID_TOKEN: 'Your session expired. Please log in again.',
};

const resolvePreviewImageUrl = (imageUrl: string) => {
  if (!imageUrl) return '';
  if (/^https?:\/\//.test(imageUrl)) return imageUrl;

  const normalizedPath = imageUrl.startsWith('/') ? imageUrl : `/${imageUrl}`;
  if (normalizedPath.startsWith('/v0/')) {
    return `${API_URL}${normalizedPath}`;
  }

  const frontendOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${frontendOrigin}${normalizedPath}`;
};

const appendPreviewCacheBust = (imageUrl: string, cacheKey: string | number) => {
  if (!imageUrl || !cacheKey) return imageUrl;
  const separator = imageUrl.includes('?') ? '&' : '?';
  return `${imageUrl}${separator}previewVersion=${encodeURIComponent(cacheKey)}`;
};

const normalizeSettings = (data: Partial<SocialShareSettings> = {}) => ({
  siteName: data.siteName || '',
  defaultDescription: data.defaultDescription || '',
  defaultImageUrl: data.defaultImageUrl || '',
  imageEnabled: data.imageEnabled !== false,
  imageAlt: data.imageAlt || '',
  updatedAt: data.updatedAt || '',
  version: data.version || 0,
});

function SocialShareEditor() {
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [settings, setSettings, loading] = useEditorDraft({
    path: '/v0/content/social-share',
    fallbackMessage: 'Error loading social share settings',
    toDraft: normalizeSettings,
    initial: normalizeSettings(),
    setError,
  });

  const descriptionLength = settings.defaultDescription.length;
  const descriptionTone = useMemo(() => {
    if (descriptionLength === 0) return 'text-fg-muted';
    if (descriptionLength < 110 || descriptionLength > 160) return 'text-warning';
    return 'text-yes';
  }, [descriptionLength]);
  const previewCacheKey = settings.updatedAt || settings.version;
  const previewImageUrl = useMemo(() => {
    const resolvedUrl = resolvePreviewImageUrl(settings.defaultImageUrl);
    return appendPreviewCacheBust(resolvedUrl, previewCacheKey);
  }, [settings.defaultImageUrl, previewCacheKey]);

  const handleInputChange = (field: keyof ReturnType<typeof normalizeSettings>, value: string | boolean) => {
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
      const data = await authenticatedApiRequest<SocialShareSettings>('/v0/admin/content/social-share', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
        reasonMessages: adminMutationReasonMessages,
        fallbackMessage: 'Failed to save social share settings',
      });
      setSettings(normalizeSettings(data));
      setMessage('Social share settings saved successfully.');
    } catch (err) {
      setError((err as Error).message || 'Error saving social share settings');
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage('');
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('imageAlt', settings.imageAlt || '');

      const data = await authenticatedApiRequest<SocialShareSettings>('/v0/admin/content/social-share/image', {
        method: 'POST',
        body: formData,
        reasonMessages: adminMutationReasonMessages,
        fallbackMessage: 'Failed to upload social share image',
      });

      setSettings(normalizeSettings(data));
      setMessage('Social share image uploaded successfully.');
    } catch (err) {
      setError((err as Error).message || 'Error uploading social share image');
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  if (loading) {
    return <LoadingSpinner label='Loading social share settings' />;
  }

  return (
    <div className='max-w-5xl space-y-5'>
      <div>
        <h3 className='text-title-sm font-semibold text-fg'>Social share settings</h3>
        <p className='mt-1 max-w-prose text-body-sm text-fg-secondary'>
          Configure the default Open Graph image, fallback description, and site name used by public market share cards.
        </p>
      </div>

      {message && <InlineAlert tone='success'>{message}</InlineAlert>}
      {error && <InlineAlert>{error}</InlineAlert>}

      <div className='grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]'>
        <div className='panel panel-pad min-w-0 space-y-5'>
          <div>
            <label htmlFor='share-site-name' className='field-label'>
              Site name
            </label>
            <input
              id='share-site-name'
              type='text'
              maxLength={80}
              value={settings.siteName}
              onChange={(e) => handleInputChange('siteName', e.target.value)}
              className='input'
              placeholder='SocialPredict'
            />
          </div>

          <div>
            <div className='flex items-baseline justify-between gap-4'>
              <label htmlFor='share-description' className='field-label'>
                Default description
              </label>
              <span className={`text-caption tabular ${descriptionTone}`}>{descriptionLength}/220</span>
            </div>
            <textarea
              id='share-description'
              maxLength={220}
              rows={4}
              value={settings.defaultDescription}
              onChange={(e) => handleInputChange('defaultDescription', e.target.value)}
              aria-describedby='share-description-hint'
              className='input'
              placeholder='Prediction markets for the social web'
            />
            <p id='share-description-hint' className='field-hint'>
              {descriptionGuidance}
            </p>
          </div>

          <div className='space-y-4'>
            <div>
              <label htmlFor='share-image-file' className='field-label'>
                Default Open Graph image
              </label>
              <input
                id='share-image-file'
                type='file'
                accept='image/png,image/jpeg,image/webp'
                onChange={handleImageUpload}
                disabled={uploading}
                aria-describedby='share-image-hint'
                className='block w-full min-w-0 text-body-sm text-fg-secondary file:mr-3 file:h-9 file:cursor-pointer file:rounded-md file:border file:border-border-subtle file:bg-surface-2 file:px-3 file:text-body-sm file:font-semibold file:text-fg hover:file:bg-surface-3 disabled:opacity-50'
              />
              <p id='share-image-hint' className='field-hint'>
                {uploading ? 'Uploading image…' : imageGuidance}
              </p>
            </div>
            <label className='flex cursor-pointer items-start gap-3 rounded-md border border-warning/40 bg-warning-subtle p-3 text-body-sm text-fg'>
              <input
                type='checkbox'
                checked={settings.imageEnabled}
                onChange={(e) => handleInputChange('imageEnabled', e.target.checked)}
                className='mt-0.5 h-4 w-4 shrink-0 accent-accent'
              />
              <span>
                <span className='block font-semibold'>Include image metadata on shared market pages</span>
                <span className='mt-1 block text-fg-secondary'>
                  Turn this off if public link previews are creating too much image traffic. Market pages will still share title, description, and URL metadata.
                </span>
              </span>
            </label>
            <div>
              <label htmlFor='share-image-url' className='field-label'>
                Current image URL
              </label>
              <input
                id='share-image-url'
                type='text'
                maxLength={500}
                value={settings.defaultImageUrl}
                onChange={(e) => handleInputChange('defaultImageUrl', e.target.value)}
                aria-describedby='share-image-url-hint'
                className='input'
                placeholder='/og/socialpredict-share.png'
              />
              <p id='share-image-url-hint' className='field-hint'>
                {hostedImageGuidance}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor='share-image-alt' className='field-label'>
              Image alt text
            </label>
            <input
              id='share-image-alt'
              type='text'
              maxLength={160}
              value={settings.imageAlt}
              onChange={(e) => handleInputChange('imageAlt', e.target.value)}
              className='input'
              placeholder='SocialPredict share card'
            />
          </div>

          <div className='flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-4'>
            <span className='text-caption text-fg-muted tabular'>Current version: {settings.version}</span>
            <button type='button' onClick={handleSave} disabled={saving} className='btn btn-primary'>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </div>

        <aside className='panel panel-pad h-fit min-w-0 space-y-3'>
          <h4 className='text-body font-semibold text-fg'>Share preview</h4>
          <div className='overflow-hidden rounded-xl border border-border-subtle bg-canvas'>
            <div className='flex aspect-[1200/630] items-center justify-center bg-surface-2 text-body-sm text-fg-muted'>
              {settings.imageEnabled && previewImageUrl ? (
                <img key={previewImageUrl} src={previewImageUrl} alt={settings.imageAlt || 'Social share preview'} className='h-full w-full object-cover' />
              ) : settings.imageEnabled ? (
                'No default image URL'
              ) : (
                'Image metadata disabled'
              )}
            </div>
            <div className='p-3'>
              <p className='text-caption text-fg-muted'>Public market card</p>
              <p className='mt-1 font-semibold text-fg wrap-anywhere'>Example Market | {settings.siteName || 'SocialPredict'}</p>
              <p className='mt-1 text-body-sm text-fg-secondary wrap-anywhere'>{settings.defaultDescription || 'Prediction markets for the social web'}</p>
            </div>
          </div>
          <p className='text-caption text-fg-muted'>
            Market pages still use the market title and description when present. These settings provide the site name, fallback description, and default image.
          </p>
        </aside>
      </div>
    </div>
  );
}

export default SocialShareEditor;
