// Keys nest so one prefix invalidation reaches every view of the same thing:
// ['market', id] covers its details, card history and activity tabs; ['user', name] covers credit, portfolio and financials.
export const queryKeys = {
  frontendConfig: () => ['setup', 'frontend'],
  homeContent: () => ['content', 'home'],
  discoveryLayout: (slug) => ['content', 'discovery', slug],
  marketTags: () => ['market-tags'],

  market: (id) => ['market', String(id)],
  marketDetails: (id) => ['market', String(id), 'details'],
  marketRaw: (id) => ['market', String(id), 'raw'],
  marketHistory: (id) => ['market', String(id), 'history'],
  marketActivity: (id, resource, page) => ['market', String(id), resource, page],

  group: (id) => ['group', String(id)],
  // One cached body per group; the card and the group page each read it through their own `select`.
  groupData: (id) => ['group', String(id), 'data'],
  groupActivity: (id, resource, page) => ['group', String(id), resource, page],

  feeds: () => ['feed'],
  feed: (params) => ['feed', 'pages', params],
  feedSearch: (params) => ['feed', 'search', params],
  related: (tagSlug) => ['feed', 'related', tagSlug],

  user: (username) => ['user', username],
  userInfo: (username) => ['user', username, 'info'],
  privateProfile: (username) => ['user', username, 'private'],
  userCredit: (username) => ['user', username, 'credit'],
  portfolio: (username) => ['user', username, 'portfolio'],
  financial: (username) => ['user', username, 'financial'],
  ownedMarkets: (username, page) => ['user', username, 'owned', page],

  stats: () => ['stats'],
  admin: (...parts) => ['admin', ...parts],
};

// After a buy or sell: the market (and its group), the trader's balances, and any list showing prices.
export const invalidateAfterTrade = (client, { marketId, groupId, username }) =>
  Promise.all([
    marketId != null && client.invalidateQueries({ queryKey: queryKeys.market(marketId) }),
    groupId != null && client.invalidateQueries({ queryKey: queryKeys.group(groupId) }),
    username && client.invalidateQueries({ queryKey: queryKeys.user(username) }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
  ]);

// Resolution pays out every holder, so all cached balances are stale, not just the resolver's.
export const invalidateAfterResolve = (client, { marketId, groupId }) =>
  Promise.all([
    marketId != null && client.invalidateQueries({ queryKey: queryKeys.market(marketId) }),
    groupId != null && client.invalidateQueries({ queryKey: queryKeys.group(groupId) }),
    client.invalidateQueries({ queryKey: ['user'] }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
    client.invalidateQueries({ queryKey: queryKeys.stats() }),
  ]);

export const invalidateAfterCreate = (client, { username }) =>
  Promise.all([
    username && client.invalidateQueries({ queryKey: queryKeys.user(username) }),
    client.invalidateQueries({ queryKey: queryKeys.feeds() }),
  ]);
