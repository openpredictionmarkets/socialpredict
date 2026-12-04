import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import { getMarketGovernanceSettings, updateMarketGovernanceSettings } from '../../../../api/marketDescriptionAmendmentsApi';
import { normalizeAnswerAdditionApprovalPolicy } from './governance';
import type { GovernanceSettingsState } from './governance';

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
  const { token } = useAuth();
  const [settings, setSettings] = useState<GovernanceSettingsState>({
    autoApproveDescriptionAmendments: false,
    autoApproveMarketProposals: false,
    autoApproveMarketGroupAnswers: false,
    marketGroupAnswerAdditionApprovalPolicy: 'moderator',
    version: 0,
  });
  const [draft, setDraft] = useState('moderator');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return undefined;
    let ignore = false;
    const loadSettings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMarketGovernanceSettings({ token });
        if (!ignore) {
          const policy = normalizeAnswerAdditionApprovalPolicy(
            data.marketGroupAnswerAdditionApprovalPolicy,
            data.autoApproveMarketGroupAnswers,
          );
          setSettings({
            ...data,
            marketGroupAnswerAdditionApprovalPolicy: policy,
          });
          setDraft(policy);
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load answer option approval settings.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };
    loadSettings();
    return () => {
      ignore = true;
    };
  }, [token]);

  const saveSettings = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const saved = await updateMarketGovernanceSettings({
        token,
        autoApproveDescriptionAmendments: Boolean(settings.autoApproveDescriptionAmendments),
        autoApproveMarketProposals: Boolean(settings.autoApproveMarketProposals),
        autoApproveMarketGroupAnswers: draft === 'auto',
        marketGroupAnswerAdditionApprovalPolicy: draft,
        version: settings.version,
      });
      const policy = normalizeAnswerAdditionApprovalPolicy(
        saved.marketGroupAnswerAdditionApprovalPolicy,
        saved.autoApproveMarketGroupAnswers,
      );
      setSettings({
        ...saved,
        marketGroupAnswerAdditionApprovalPolicy: policy,
      });
      setDraft(policy);
      setMessage('Answer option approval policy saved.');
    } catch (err) {
      setError((err as Error).message || 'Unable to save answer option approval policy.');
    } finally {
      setSaving(false);
    }
  };

  const changed = draft !== normalizeAnswerAdditionApprovalPolicy(
    settings.marketGroupAnswerAdditionApprovalPolicy,
    settings.autoApproveMarketGroupAnswers,
  );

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
      {error && <div role="alert" className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">{error}</div>}
      {message && <div role="status" className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">{message}</div>}
    </div>
  );
};
