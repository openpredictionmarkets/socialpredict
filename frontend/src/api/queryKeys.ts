import type { QueryClient, QueryKey } from '@tanstack/react-query';

type Id = string | number;
// Keys built before the auth state has a username carry null or undefined, as at runtime.
type Username = string | null | undefined;

// Keys nest so one prefix invalidation reaches every view of the same thing:
// ['market', id] covers its details, card history and activity tabs; ['user', name] covers credit, portfolio and financials.
export const queryKeys = {
  frontendConfig: (): QueryKey => ['setup', 'frontend'],
  setup: (): QueryKey => ['setup', 'economics'],
  homeContent: (): QueryKey => ['content', 'home'],
  discoveryLayout: (slug: string): QueryKey => ['content', 'discovery', slug],
  marketTags: (): QueryKey => ['market-tags'],

  market: (id: Id): QueryKey => ['market', String(id)],
  marketDetails: (id: Id): QueryKey => ['market', String(id), 'details'],
  marketHistory: (id: Id): QueryKey => ['market', String(id), 'history'],
  marketActivity: (id: Id, resource: string, page: number): QueryKey => ['market', String(id), resource, page],

  group: (id: Id): QueryKey => ['group', String(id)],
  // One cached body per group; the card and the group page each read it through their own `select`.
  groupData: (id: Id | null | undefined): QueryKey => ['group', String(id), 'data'],
  groupActivity: (id: Id, resource: string, page: number): QueryKey => ['group', String(id), resource, page],

  feeds: (): QueryKey => ['feed'],
  feed: (params: object): QueryKey => ['feed', 'pages', params],
  feedSearch: (params: object): QueryKey => ['feed', 'search', params],
  related: (tagSlug: string): QueryKey => ['feed', 'related', tagSlug],

  user: (username: Username): QueryKey => ['user', username],
  userInfo: (username: Username): QueryKey => ['user', username, 'info'],
  privateProfile: (username: Username): QueryKey => ['user', username, 'private'],
  userCredit: (username: Username): QueryKey => ['user', username, 'credit'],
  portfolio: (username: Username): QueryKey => ['user', username, 'portfolio'],
  financial: (username: Username): QueryKey => ['user', username, 'financial'],
  ownedMarkets: (username: Username, page: number): QueryKey => ['user', username, 'owned', page],

  // The governance lists a moderator sees on their own profile.
  profileLifecycle: (username: Username, params: object): QueryKey => ['user', username, 'lifecycle', params],
  profileChanges: (username: Username, params: object): QueryKey => ['user', username, 'changes', params],
  stewardAnswerAdditions: (groupId: Id, status: string): QueryKey => ['answer-additions', String(groupId), status],

  stats: (): QueryKey => ['stats'],
  admin: (...parts: string[]): QueryKey => ['admin', ...parts],
  // Every admin review queue and the pending counts sit under ['admin', 'review'].
  reviewCounts: (): QueryKey => ['admin', 'review', 'counts'],
  reviewQueue: (resource: string, params: object): QueryKey => ['admin', 'review', resource, params],
  governanceSettings: (): QueryKey => ['admin', 'governance'],
  adminUsers: (params: object): QueryKey => ['admin', 'users', params],
};

// After a buy or sell: the market (and its group), the trader's balances, and any list showing prices.
interface InvalidateTarget {
  marketId?: Id | null;
  groupId?: Id | null;
  username?: string | null;
}

export const invalidateAfterTrade = (client: QueryClient, { marketId, groupId, username }: InvalidateTarget) =>
  Promise.all([
    marketId != null && client.invalidateQueries({ queryKey: queryKeys.market(marketId) }),
    groupId != null && client.invalidateQueries({ queryKey: queryKeys.group(groupId) }),
    username && client.invalidateQueries({ queryKey: queryKeys.user(username) }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
  ]);

// Resolution pays out every holder, so all cached balances are stale, not just the resolver's.
export const invalidateAfterResolve = (client: QueryClient, { marketId, groupId }: InvalidateTarget) =>
  Promise.all([
    marketId != null && client.invalidateQueries({ queryKey: queryKeys.market(marketId) }),
    groupId != null && client.invalidateQueries({ queryKey: queryKeys.group(groupId) }),
    client.invalidateQueries({ queryKey: ['user'] }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
    client.invalidateQueries({ queryKey: queryKeys.stats() }),
  ]);

export const invalidateAfterCreate = (client: QueryClient, { username }: InvalidateTarget) =>
  Promise.all([
    username && client.invalidateQueries({ queryKey: queryKeys.user(username) }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
    // A moderator's proposal waits in the admin queue; the admin loads it on the next visit.
    client.invalidateQueries({ queryKey: ['admin', 'review'], refetchType: 'none' }),
  ]);

interface ReviewTarget {
  marketIds?: Array<Id | null | undefined>;
  groupId?: Id | null;
  usernames?: Array<string | null | undefined>;
  feeds?: boolean;
}

const isGovernanceList = (key: QueryKey) => key[2] === 'lifecycle' || key[2] === 'changes';

// After a review decision: every review queue and pending count, the profile and steward governance lists,
// and the public views of whatever the decision changed.
// A new proposal (answer option or amendment) waits in the review queues, the badge counts and the proposer's profile.
// Marked stale only: the page that submitted it shows none of them, and the next visit loads them fresh.
export const markProposalQueuesStale = (client: QueryClient) =>
  Promise.all([
    client.invalidateQueries({ queryKey: ['admin', 'review'], refetchType: 'none' }),
    client.invalidateQueries({ queryKey: ['answer-additions'], refetchType: 'none' }),
    client.invalidateQueries({ queryKey: ['user'], predicate: (query) => isGovernanceList(query.queryKey), refetchType: 'none' }),
  ]);

export const invalidateAfterReview = (client: QueryClient, { marketIds = [], groupId, usernames = [], feeds = false }: ReviewTarget) =>
  Promise.all([
    client.invalidateQueries({ queryKey: ['admin', 'review'] }),
    client.invalidateQueries({ queryKey: ['answer-additions'] }),
    client.invalidateQueries({ queryKey: ['user'], predicate: (query) => isGovernanceList(query.queryKey) }),
    ...marketIds.filter((id) => id != null).map((id) => client.invalidateQueries({ queryKey: queryKeys.market(id!) })),
    groupId != null && client.invalidateQueries({ queryKey: queryKeys.group(groupId) }),
    ...usernames.filter(Boolean).map((username) => client.invalidateQueries({ queryKey: queryKeys.user(username) })),
    feeds && client.invalidateQueries({ queryKey: queryKeys.feeds() }),
  ]);
