export const lifecycleTabByStatus: Record<string, string> = {
  proposed: 'Proposed Markets',
  published: 'Published Markets',
  rejected: 'Rejected Markets',
};

export const amendmentTabByStatus: Record<string, string> = {
  pending: 'Pending Amendments',
  approved: 'Approved Amendments',
  rejected: 'Rejected Amendments',
};

export const answerOptionTabByStatus: Record<string, string> = {
  pending: 'Pending Answer Options',
  approved: 'Approved Answer Options',
  rejected: 'Rejected Answer Options',
};

export const lifecycleShortLabelByStatus: Record<string, string> = {
  proposed: 'Proposed',
  published: 'Published',
  rejected: 'Rejected',
};

export const reviewShortLabelByStatus: Record<string, string> = {
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
};

export const accountTabLabels = ['Details', 'Portfolio', 'Financials'];
export const LEGACY_ACCOUNT_TAB: Record<string, string> = { 'User Info': 'Details' };
export const statusFromLegacyTab = (label: string, lookup: Record<string, string>) => {
  const entry = Object.entries(lookup).find(([, tabLabel]) => tabLabel === label);
  return entry?.[0] || '';
};

export const STATUS_OPTIONS = (lookup: Record<string, string>) => Object.entries(lookup).map(([value, label]) => ({ value, label }));
