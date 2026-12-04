import { useEffect, useState } from 'react';
import { useAuth } from '../../../../helpers/AuthContent';
import { getMarketGovernanceSettings, updateMarketGovernanceSettings } from '../../../../api/marketDescriptionAmendmentsApi';
import { normalizeAnswerAdditionApprovalPolicy } from './governance';
import type { ReactNode } from 'react';
import type { GovernanceSettingsState, GovernanceToggleKey } from './governance';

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
  const { token } = useAuth();
  const [settings, setSettings] = useState<GovernanceSettingsState>({
    autoApproveDescriptionAmendments: false,
    autoApproveMarketProposals: false,
    autoApproveMarketGroupAnswers: false,
    marketGroupAnswerAdditionApprovalPolicy: 'moderator',
    version: 0,
  });
  const [draft, setDraft] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    let ignore = false;
    const loadSettings = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getMarketGovernanceSettings({ token });
        if (!ignore) {
          setSettings({
            ...data,
            marketGroupAnswerAdditionApprovalPolicy: normalizeAnswerAdditionApprovalPolicy(
              data.marketGroupAnswerAdditionApprovalPolicy,
              data.autoApproveMarketGroupAnswers,
            ),
          });
          setDraft(Boolean(data[settingKey]));
        }
      } catch (err) {
        if (!ignore) {
          setError((err as Error).message || 'Unable to load governance settings.');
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
  }, [token, settingKey]);

  const saveSettings = async () => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const nextSettings = {
        autoApproveDescriptionAmendments: Boolean(settings.autoApproveDescriptionAmendments),
        autoApproveMarketProposals: Boolean(settings.autoApproveMarketProposals),
        autoApproveMarketGroupAnswers: Boolean(settings.autoApproveMarketGroupAnswers),
        marketGroupAnswerAdditionApprovalPolicy: normalizeAnswerAdditionApprovalPolicy(
          settings.marketGroupAnswerAdditionApprovalPolicy,
          settings.autoApproveMarketGroupAnswers,
        ),
        [settingKey]: draft,
      };
      const saved = await updateMarketGovernanceSettings({
        token,
        autoApproveDescriptionAmendments: nextSettings.autoApproveDescriptionAmendments,
        autoApproveMarketProposals: nextSettings.autoApproveMarketProposals,
        autoApproveMarketGroupAnswers: nextSettings.autoApproveMarketGroupAnswers,
        marketGroupAnswerAdditionApprovalPolicy: nextSettings.marketGroupAnswerAdditionApprovalPolicy,
        version: settings.version,
      });
      setSettings({
        ...saved,
        marketGroupAnswerAdditionApprovalPolicy: normalizeAnswerAdditionApprovalPolicy(
          saved.marketGroupAnswerAdditionApprovalPolicy,
          saved.autoApproveMarketGroupAnswers,
        ),
      });
      setDraft(Boolean(saved[settingKey]));
      setMessage(savedMessage);
    } catch (err) {
      setError((err as Error).message || 'Unable to save governance settings.');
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
      {error && <div role="alert" className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg">{error}</div>}
      {message && <div role="status" className="rounded-md border border-yes/40 bg-yes-subtle px-3 py-2.5 text-body-sm text-fg">{message}</div>}
    </div>
  );
};
