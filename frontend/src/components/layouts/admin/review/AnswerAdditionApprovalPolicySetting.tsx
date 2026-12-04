import { useState } from 'react';
import { normalizeAnswerAdditionApprovalPolicy } from './governance';
import { ReviewNotices } from './ReviewControls';
import { useGovernanceSettings } from './useGovernanceSettings';

const marketGroupAnswerPolicyOptions = [
  {
    value: 'auto',
    title: 'Auto-approve all answer options',
    description: 'Every active moderator answer option is immediately added to its grouped market.',
  },
  {
    value: 'moderator',
    title: 'Let the steward choose per market',
    description: 'Default. The grouped market steward controls auto-approval with the toggle on that market page.',
  },
  {
    value: 'admin',
    title: 'Only admins approve answer options',
    description: 'Answer options from other moderators stay pending for admin review, regardless of the steward toggle.',
  },
];

export const AnswerAdditionApprovalPolicySetting = () => {
  const { settings, loading, loadError, save } = useGovernanceSettings('Unable to load answer option approval settings.');
  const savedPolicy = normalizeAnswerAdditionApprovalPolicy(
    settings.marketGroupAnswerAdditionApprovalPolicy,
    settings.autoApproveMarketGroupAnswers,
  );
  const [draftOverride, setDraft] = useState<string | null>(null);
  const draft = draftOverride ?? savedPolicy;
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
        autoApproveMarketGroupAnswers: draft === 'auto',
        marketGroupAnswerAdditionApprovalPolicy: draft,
      });
      setDraft(null);
      setMessage('Answer option approval policy saved.');
    } catch (err) {
      setSaveError((err as Error).message || 'Unable to save answer option approval policy.');
    } finally {
      setSaving(false);
    }
  };

  const changed = draft !== savedPolicy;

  return (
    <div className="panel panel-pad grid min-w-0 gap-3">
      <div>
        <h3 className="text-body font-semibold text-fg">Answer option approval policy</h3>
        <p className="mt-1 text-body-sm text-fg-secondary">
          Controls what happens when active moderators add answer options to grouped markets.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2">
        {marketGroupAnswerPolicyOptions.map((option) => (
          <label
            key={option.value}
            className={`flex cursor-pointer gap-3 rounded-md border p-3 text-body-sm transition-colors duration-fast ${
              draft === option.value
                ? 'border-fg bg-surface-2 text-fg'
                : 'border-border-subtle text-fg-secondary hover:border-border-strong'
            }`}
          >
            <input
              type="radio"
              name="marketGroupAnswerAdditionApprovalPolicy"
              value={option.value}
              checked={draft === option.value}
              disabled={loading || saving}
              onChange={(event) => setDraft(event.target.value)}
              className="mt-0.5 h-4 w-4 shrink-0 accent-accent"
            />
            <span>
              <span className="block font-semibold">{option.title}</span>
              <span className="mt-0.5 block text-caption text-fg-muted">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <span className="text-caption text-fg-muted">Version {settings.version || 1}</span>
        <button
          type="button"
          disabled={loading || saving || !changed}
          onClick={saveSettings}
          className="btn btn-secondary"
        >
          {saving ? 'Saving…' : 'Save policy'}
        </button>
      </div>
      <ReviewNotices error={error} success={message} />
    </div>
  );
};
