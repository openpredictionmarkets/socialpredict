import type { MarketGovernanceSettings } from '../../../../api/types';

export type GovernanceToggleKey = 'autoApproveDescriptionAmendments' | 'autoApproveMarketProposals' | 'autoApproveMarketGroupAnswers';

// The settings before the first load carry no audit fields.
export type GovernanceSettingsState = Omit<MarketGovernanceSettings, 'updatedAt'> & { updatedAt?: string };

export const normalizeAnswerAdditionApprovalPolicy = (value: string | undefined, legacyAutoApprove = false) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'auto' || normalized === 'admin' || normalized === 'moderator') {
    return normalized;
  }
  return legacyAutoApprove ? 'auto' : 'moderator';
};
