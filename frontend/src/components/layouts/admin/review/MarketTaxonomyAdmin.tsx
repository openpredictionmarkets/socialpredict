import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../../api/queryKeys';
import { useAuth } from '../../../../helpers/AuthContent';
import LoadingSpinner from '../../../loaders/LoadingSpinner';
import { createAdminMarketTag, listAdminMarketTags, updateAdminMarketTag } from '../../../../api/marketTagsApi';
import { emptyTagForm, MarketTagForm } from './MarketTagForm';
import { MarketTagRow } from './MarketTagRow';
import { ReviewNotices } from './ReviewControls';
import type { FormEvent } from 'react';
import type { AdminMarketTag } from '../../../../api/types';
import type { MarketTagFormState } from './MarketTagForm';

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

  const updateForm = (updates: Partial<MarketTagFormState>) => {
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

      <ReviewNotices error={error} success={successMessage} />

      <MarketTagForm form={form} onChange={updateForm} onSubmit={createTag} />

      <div className="grid grid-cols-1 gap-3">
        {tags.map((tag) => (
          <MarketTagRow
            key={tag.slug}
            tag={tag}
            busy={busySlug === tag.slug}
            onToggleActive={() => setTagActive(tag, !tag.isActive)}
          />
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
