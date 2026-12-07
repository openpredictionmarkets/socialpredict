import type { MarketDescriptionAmendment, MarketGroupAnswerAddition } from '../../api/types';

// A grouped amendment row stands for the same amendment on each of the group's answers.
export type AmendmentRow = MarketDescriptionAmendment & { childAmendments?: MarketDescriptionAmendment[] };

interface MarketChangeArgs {
  marketType: string;
  amendment?: AmendmentRow | null;
  answerOption?: MarketGroupAnswerAddition | null;
}

export interface MarketChange {
  key: string;
  marketType: string;
  title: string;
  href: string;
  amendments: AmendmentRow[];
  answerOptions: MarketGroupAnswerAddition[];
  groupId: number;
  marketId: number;
}

export const amendmentNumber = (version: number | null | undefined) => Math.max(1, Number(version || 2) - 1);

export const isGroupedAmendment = (amendment: AmendmentRow | null | undefined) => Boolean(amendment?.marketGroup?.id);

export const amendmentRowKey = (amendment: AmendmentRow) => {
  if (!isGroupedAmendment(amendment)) {
    return `amendment:${amendment?.id}`;
  }
  return [
    'group-amendment',
    // isGroupedAmendment checked the group link.
    amendment.marketGroup!.id,
    amendment.status,
    amendment.body,
    amendment.createdBy,
    amendment.submitReason || '',
  ].join('|');
};

const compactDescriptionAmendments = (amendments: MarketDescriptionAmendment[] = []) => {
  const rows: AmendmentRow[] = [];
  const groups = new Map<string, AmendmentRow & { childAmendments: MarketDescriptionAmendment[] }>();

  amendments.forEach((amendment) => {
    if (!isGroupedAmendment(amendment)) {
      rows.push({ ...amendment, childAmendments: [amendment] });
      return;
    }

    const key = amendmentRowKey(amendment);
    const existing = groups.get(key);
    if (!existing) {
      // isGroupedAmendment checked the group link.
      const row = {
        ...amendment,
        marketTitle: amendment.marketGroup!.questionTitle || amendment.marketTitle,
        marketDescription: amendment.marketGroup!.description || amendment.marketDescription,
        childAmendments: [amendment],
      };
      groups.set(key, row);
      rows.push(row);
      return;
    }

    existing.childAmendments.push(amendment);
    existing.childAmendments.sort((left, right) => Number(left.marketId || 0) - Number(right.marketId || 0));
  });

  return rows;
};

const marketChangeKey = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    return `group:${amendment?.marketGroup?.id || answerOption?.groupId || 0}`;
  }
  return `market:${amendment?.marketId || 0}`;
};

const marketChangeTitle = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    return amendment?.marketGroup?.questionTitle ||
      amendment?.marketTitle ||
      answerOption?.marketGroup?.questionTitle ||
      answerOption?.groupTitle ||
      `Grouped market #${answerOption?.groupId || amendment?.marketGroup?.id || ''}`;
  }
  return amendment?.marketTitle || `Market #${amendment?.marketId || ''}`;
};

const marketChangeHref = ({ marketType, amendment, answerOption }: MarketChangeArgs) => {
  if (marketType === 'grouped') {
    const childMarketId = amendment?.marketId || answerOption?.marketId;
    if (childMarketId) {
      return `/markets/${childMarketId}`;
    }
    const groupId = amendment?.marketGroup?.id || answerOption?.groupId;
    return groupId ? `/markets/group/${groupId}` : '#';
  }
  return amendment?.marketId ? `/markets/${amendment.marketId}` : '#';
};

export const groupProfileMarketChanges = ({ marketType, amendments = [], answerOptions = [] }: { marketType: string; amendments?: MarketDescriptionAmendment[]; answerOptions?: MarketGroupAnswerAddition[] }) => {
  const rows = new Map<string, MarketChange>();

  const ensureRow = ({ amendment = null, answerOption = null }: Omit<MarketChangeArgs, 'marketType'>) => {
    const key = marketChangeKey({ marketType, amendment, answerOption });
    if (!rows.has(key)) {
      rows.set(key, {
        key,
        marketType,
        title: marketChangeTitle({ marketType, amendment, answerOption }),
        href: marketChangeHref({ marketType, amendment, answerOption }),
        amendments: [],
        answerOptions: [],
        groupId: amendment?.marketGroup?.id || answerOption?.groupId || 0,
        marketId: amendment?.marketId || answerOption?.marketId || 0,
      });
    }
    // Set just above when missing.
    const row = rows.get(key)!;
    if (row.href === '#' || row.href === '/markets/group/0') {
      row.href = marketChangeHref({ marketType, amendment, answerOption });
    }
    if (!row.title || row.title.endsWith('#')) {
      row.title = marketChangeTitle({ marketType, amendment, answerOption });
    }
    return row;
  };

  compactDescriptionAmendments(amendments).forEach((amendment) => {
    ensureRow({ amendment }).amendments.push(amendment);
  });

  answerOptions.forEach((answerOption) => {
    ensureRow({ answerOption }).answerOptions.push(answerOption);
  });

  return Array.from(rows.values()).sort((left, right) => left.title.localeCompare(right.title));
};

const normalizedSearch = (value: string | null | undefined) => String(value || '').trim().toLowerCase();

const marketChangeSearchText = (change: MarketChange) => [
  change.title,
  change.key,
  change.marketType,
  change.groupId ? `group ${change.groupId}` : '',
  change.marketId ? `market ${change.marketId}` : '',
  ...(change.amendments || []).flatMap((amendment) => [
    amendment.marketTitle,
    amendment.marketDescription,
    amendment.body,
    amendment.submitReason,
    amendment.createdBy,
    amendment.marketId ? `market ${amendment.marketId}` : '',
    amendment.marketGroup?.questionTitle,
    amendment.marketGroup?.answerLabel,
    amendment.marketGroup?.id ? `group ${amendment.marketGroup.id}` : '',
    ...(amendment.childAmendments || []).map((child) => child.marketGroup?.answerLabel || `market ${child.marketId}`),
  ]),
  ...(change.answerOptions || []).flatMap((addition) => [
    addition.groupTitle,
    addition.answerLabel,
    addition.proposedBy,
    addition.reviewedBy,
    addition.rejectionReason,
    addition.groupId ? `group ${addition.groupId}` : '',
    addition.marketId ? `market ${addition.marketId}` : '',
    addition.marketGroup?.questionTitle,
  ]),
].filter(Boolean).join(' ').toLowerCase();

export const filterMarketChanges = (changes: MarketChange[], query: string) => {
  const needle = normalizedSearch(query);
  if (!needle) {
    return changes;
  }
  return changes.filter((change) => marketChangeSearchText(change).includes(needle));
};
