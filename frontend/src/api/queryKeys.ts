import type { QueryClient, QueryKey } from '@tanstack/react-query';

type Id = string | number;
// Keys built before the auth state has a username carry null or undefined, as at runtime.
type Username = string | null | undefined;

// Keys nest so one prefix invalidation reaches every view of the same thing:
// ['market', id] covers its details, card history and activity tabs; ['user', name] covers credit, portfolio and financials.
export const queryKeys = {
  frontendConfig: (): QueryKey => ['setup', 'frontend'],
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

  stats: (): QueryKey => ['stats'],
  admin: (...parts: string[]): QueryKey => ['admin', ...parts],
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
  ]);
