import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../../helpers/AuthContent';
import { queryKeys } from '../../../../api/queryKeys';
import { getMarketGovernanceSettings, updateMarketGovernanceSettings } from '../../../../api/marketDescriptionAmendmentsApi';
import { normalizeAnswerAdditionApprovalPolicy } from './governance';
import type { MarketGovernanceSettings } from '../../../../api/types';
import type { GovernanceSettingsState } from './governance';

const defaultSettings: GovernanceSettingsState = {
  autoApproveDescriptionAmendments: false,
  autoApproveMarketProposals: false,
  autoApproveMarketGroupAnswers: false,
  marketGroupAnswerAdditionApprovalPolicy: 'moderator',
  version: 0,
};

const normalize = (data: MarketGovernanceSettings) => ({
  ...data,
  marketGroupAnswerAdditionApprovalPolicy: normalizeAnswerAdditionApprovalPolicy(
    data.marketGroupAnswerAdditionApprovalPolicy,
    data.autoApproveMarketGroupAnswers,
  ),
});

type GovernanceUpdate = Omit<GovernanceSettingsState, 'version' | 'updatedAt'>;

/**
 * The governance settings every auto-approval control edits. One cache entry, so a save on one control
 * hands the new version to the others; each visit loads fresh, as another admin may have saved since.
 */
export const useGovernanceSettings = (loadFallback: string) => {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.governanceSettings(),
    queryFn: () => getMarketGovernanceSettings({ token }).then(normalize),
    enabled: Boolean(token),
    staleTime: 0,
  });
  const settings: GovernanceSettingsState = query.data ?? defaultSettings;

  const save = async (update: GovernanceUpdate) => {
    const saved = normalize(await updateMarketGovernanceSettings({ token, ...update, version: settings.version }));
    queryClient.setQueryData(queryKeys.governanceSettings(), saved);
    return saved;
  };

  return {
    settings,
    loading: query.isPending,
    loadError: query.isError ? query.error.message || loadFallback : '',
    save,
  };
};
