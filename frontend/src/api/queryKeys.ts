import type { QueryClient } from '@tanstack/react-query';

type Id = string | number;

// Keys nest so one prefix invalidation reaches every view of the same thing:
// ['market', id] covers its details, card history and activity tabs; ['user', name] covers credit, portfolio and financials.
export const queryKeys = {
  frontendConfig: () => ['setup', 'frontend'],
  homeContent: () => ['content', 'home'],
  discoveryLayout: (slug: string) => ['content', 'discovery', slug],
  marketTags: () => ['market-tags'],

  market: (id: Id) => ['market', String(id)],
  marketDetails: (id: Id) => ['market', String(id), 'details'],
  marketRaw: (id: Id) => ['market', String(id), 'raw'],
  marketHistory: (id: Id) => ['market', String(id), 'history'],
  marketActivity: (id: Id, resource: string, page: number) => ['market', String(id), resource, page],

  group: (id: Id) => ['group', String(id)],
  // One cached body per group; the card and the group page each read it through their own `select`.
  groupData: (id: Id) => ['group', String(id), 'data'],
  groupActivity: (id: Id, resource: string, page: number) => ['group', String(id), resource, page],

  feeds: () => ['feed'],
  feed: (params: object) => ['feed', 'pages', params],
  feedSearch: (params: object) => ['feed', 'search', params],
  related: (tagSlug: string) => ['feed', 'related', tagSlug],

  user: (username: string) => ['user', username],
  userInfo: (username: string) => ['user', username, 'info'],
  privateProfile: (username: string) => ['user', username, 'private'],
  userCredit: (username: string) => ['user', username, 'credit'],
  portfolio: (username: string) => ['user', username, 'portfolio'],
  financial: (username: string) => ['user', username, 'financial'],
  ownedMarkets: (username: string, page: number) => ['user', username, 'owned', page],

  stats: () => ['stats'],
  admin: (...parts: string[]) => ['admin', ...parts],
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
