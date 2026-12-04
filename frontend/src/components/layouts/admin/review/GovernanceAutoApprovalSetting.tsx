import { useState } from 'react';
import { normalizeAnswerAdditionApprovalPolicy } from './governance';
import { ReviewNotices } from './ReviewControls';
import { useGovernanceSettings } from './useGovernanceSettings';
import type { ReactNode } from 'react';
import type { GovernanceToggleKey } from './governance';

interface GovernanceAutoApprovalSettingProps {
  settingKey: GovernanceToggleKey;
  title: ReactNode;
  description: ReactNode;
  savedMessage: string;
}

export const GovernanceAutoApprovalSetting = ({
  settingKey,
  title,
  description,
  savedMessage,
}: GovernanceAutoApprovalSettingProps) => {
  const { settings, loading, loadError, save } = useGovernanceSettings('Unable to load governance settings.');
  const [draftOverride, setDraft] = useState<boolean | null>(null);
  const draft = draftOverride ?? Boolean(settings[settingKey]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [message, setMessage] = useState('');
  const error = saveError || loadError;

  const saveSettings = async () => {
    setSaving(true);
    setSaveError('');
    setMessage('');
    try {
      await save({
        autoApproveDescriptionAmendments: Boolean(settings.autoApproveDescriptionAmendments),
        autoApproveMarketProposals: Boolean(settings.autoApproveMarketProposals),
        autoApproveMarketGroupAnswers: Boolean(settings.autoApproveMarketGroupAnswers),
        marketGroupAnswerAdditionApprovalPolicy: normalizeAnswerAdditionApprovalPolicy(
          settings.marketGroupAnswerAdditionApprovalPolicy,
          settings.autoApproveMarketGroupAnswers,
        ),
        [settingKey]: draft,
      });
      setDraft(null);
      setMessage(savedMessage);
    } catch (err) {
      setSaveError((err as Error).message || 'Unable to save governance settings.');
    } finally {
      setSaving(false);
    }
  };

  const changed = draft !== Boolean(settings[settingKey]);

  return (
    <div className="panel panel-pad grid min-w-0 gap-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <label className="flex cursor-pointer items-start gap-3 text-body-sm text-fg">
          <input
            type="checkbox"
            checked={draft}
            disabled={loading || saving}
            onChange={(event) => setDraft(event.target.checked)}
            className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
          />
          <span>
            <span className="block font-semibold text-fg">{title}</span>
            <span className="mt-0.5 block text-fg-secondary">{description}</span>
          </span>
        </label>
        <button
          type="button"
          disabled={loading || saving || !changed}
          onClick={saveSettings}
          className="btn btn-secondary"
        >
          {saving ? 'Saving…' : 'Save setting'}
        </button>
      </div>
      <span className="text-caption text-fg-muted">Version {settings.version || 1}</span>
      <ReviewNotices error={error} success={message} />
    </div>
  );
};
