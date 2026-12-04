import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../../api/queryKeys';
import { useAuth } from '../../../../helpers/AuthContent';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { createAdminMarketTag, listAdminMarketTags, updateAdminMarketTag } from '../../../../api/marketTagsApi';
import MarketTagChips from '../../../markets/MarketTagChips';
import { ColorKeyPicker } from './ColorKeyPicker';
import type { FormEvent } from 'react';
import type { AdminMarketTag } from '../../../../api/types';

const emptyTagForm = {
  slug: '',
  displayName: '',
  description: '',
  colorKey: 'slate',
  sortOrder: 0,
};

export const MarketTaxonomyAdmin = () => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  // Public pages cache the tag list; editors list active tags.
  const afterTagChange = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.marketTags() });
    queryClient.invalidateQueries({ queryKey: queryKeys.admin('market-tags') });
  };
  const [tags, setTags] = useState<AdminMarketTag[]>([]);
  const [form, setForm] = useState(emptyTagForm);
  const [loading, setLoading] = useState(true);
  const [busySlug, setBusySlug] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadTags = async () => {
    if (!token) {
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await listAdminMarketTags({ token, includeInactive: true });
      setTags(result.tags || []);
    } catch (err) {
      setError((err as Error).message || 'Unable to load market tags.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const updateForm = (updates: Partial<typeof emptyTagForm>) => {
    setForm((current) => ({ ...current, ...updates }));
  };

  const createTag = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setSuccessMessage('');
    try {
      const created = await createAdminMarketTag({ token, tag: form });
      setTags((current) => [...current, created].sort((left, right) => (
        (left.sortOrder - right.sortOrder) || String(left.displayName).localeCompare(String(right.displayName))
      )));
      setForm(emptyTagForm);
      afterTagChange();
      setSuccessMessage(`Created tag ${created.displayName}.`);
    } catch (err) {
      setError((err as Error).message || 'Unable to create market tag.');
    }
  };

  const setTagActive = async (tag: AdminMarketTag, isActive: boolean) => {
    if (!isActive) {
      const confirmed = window.confirm(
        `Deactivate "${tag.displayName}"?\n\nIt will stay visible on markets and existing layouts, but moderators/admins cannot newly assign it until reactivated.`,
      );
      if (!confirmed) {
        return;
      }
    }

    setBusySlug(tag.slug);
    setError('');
    setSuccessMessage('');
    try {
      const updated = await updateAdminMarketTag({
        token,
        slug: tag.slug,
        tag: {
          displayName: tag.displayName,
          description: tag.description || '',
          colorKey: tag.colorKey || 'slate',
          sortOrder: tag.sortOrder || 0,
          isActive,
          confirmDeactivate: !isActive,
        },
      });
      setTags((current) => current.map((item) => (item.slug === updated.slug ? updated : item)));
      afterTagChange();
      setSuccessMessage(`${updated.displayName} is now ${updated.isActive ? 'active' : 'inactive'}.`);
    } catch (err) {
      setError((err as Error).message || 'Unable to update market tag.');
    } finally {
      setBusySlug('');
    }
  };

  if (loading) {
    return <LoadingSpinner />;
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="panel panel-pad">
        <h3 className="text-title-sm font-semibold text-fg">Market tags</h3>
        <p className="mt-1 text-body-sm text-fg-secondary">
          Admins define the tag vocabulary. Moderators can attach active tags during market creation; admins can review those tags before publication.
        </p>
        <p className="mt-2 text-caption text-warning">
          Deactivating a tag does not remove it from existing markets or topic pins. It only prevents new assignments until the tag is reactivated.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">
          {error}
        </div>
      )}
      {successMessage && (
        <div role="status" className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">
          {successMessage}
        </div>
      )}

      <form onSubmit={createTag} className="panel panel-pad grid min-w-0 gap-4">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
            Display name
            <input
              value={form.displayName}
              onChange={(event) => updateForm({ displayName: event.target.value })}
              required
              maxLength={120}
              className="input"
            />
          </label>
          <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
            Slug (optional)
            <input
              value={form.slug}
              onChange={(event) => updateForm({ slug: event.target.value })}
              placeholder="auto-generated from display name"
              maxLength={64}
              className="input"
            />
          </label>
        </div>
        <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
          Description
          <textarea
            value={form.description}
            onChange={(event) => updateForm({ description: event.target.value })}
            rows={3}
            maxLength={500}
            className="input"
          />
        </label>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
            Color key
            <ColorKeyPicker
              value={form.colorKey}
              onChange={(colorKey) => updateForm({ colorKey })}
            />
          </label>
          <label className="grid min-w-0 gap-1.5 text-body-sm font-medium text-fg">
            Sort order
            <input
              type="number"
              value={form.sortOrder}
              onChange={(event) => updateForm({ sortOrder: Number(event.target.value || 0) })}
              className="input"
            />
          </label>
        </div>
        <button
          type="submit"
          className="btn btn-primary justify-self-start"
        >
          Create tag
        </button>
      </form>

      <div className="grid grid-cols-1 gap-3">
        {tags.map((tag) => (
          <div key={tag.slug} className="panel panel-pad grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,1fr),auto] md:items-center">
            <div className="min-w-0">
              <MarketTagChips tags={[tag]} />
              <div className="mt-1 font-mono text-caption text-fg-muted wrap-anywhere">{tag.slug}</div>
              {tag.description && <p className="mt-1 text-body-sm text-fg-secondary wrap-anywhere">{tag.description}</p>}
              {!tag.isActive && <p className="mt-2 text-caption text-warning">Inactive tags stay visible on historical markets and layouts but cannot be newly assigned.</p>}
            </div>
            <button
              type="button"
              disabled={busySlug === tag.slug}
              onClick={() => setTagActive(tag, !tag.isActive)}
              className={`btn btn-sm justify-self-start ${tag.isActive ? 'btn-danger' : 'btn-secondary'}`}
            >
              {tag.isActive ? 'Deactivate' : 'Reactivate'}
            </button>
          </div>
        ))}
        {!tags.length && (
          <div className="rounded-md border border-dashed border-border-strong p-6 text-center text-body-sm text-fg-muted">
            No tags have been created yet.
          </div>
        )}
      </div>
    </div>
  );
};
