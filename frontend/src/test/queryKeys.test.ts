import { describe, expect, it } from 'vitest';
import type { QueryKey } from '@tanstack/react-query';
import { invalidateAfterReview, invalidateAfterTrade, queryKeys } from '../api/queryKeys';
import { createTestQueryClient } from './queryWrapper';

describe('invalidateAfterTrade', () => {
  it('marks the market, its group, the trader and the feeds stale, and leaves other users alone', async () => {
    const client = createTestQueryClient();
    const keys = {
      details: queryKeys.marketDetails(7),
      history: queryKeys.marketHistory(7),
      bets: queryKeys.marketActivity(7, 'bets', 0),
      group: queryKeys.groupData(1),
      credit: queryKeys.userCredit('alice'),
      feed: queryKeys.feed({ status: 'active' }),
      otherMarket: queryKeys.marketDetails(8),
      otherUser: queryKeys.userCredit('bob'),
    };
    Object.values(keys).forEach((key) => client.setQueryData(key, { ok: true }));

    await invalidateAfterTrade(client, { marketId: 7, groupId: 1, username: 'alice' });

    const stale = (key: QueryKey) => client.getQueryState(key)!.isInvalidated;
    expect([keys.details, keys.history, keys.bets, keys.group, keys.credit, keys.feed].map(stale)).toEqual([true, true, true, true, true, true]);
    expect(stale(keys.otherMarket)).toBe(false);
    expect(stale(keys.otherUser)).toBe(false);
  });
});

describe('invalidateAfterReview', () => {
  it('marks the review queues, counts, governance lists and what the decision touched stale', async () => {
    const client = createTestQueryClient();
    const keys = {
      queue: queryKeys.reviewQueue('markets', { filter: 'proposed', search: '', page: 0 }),
      counts: queryKeys.reviewCounts(),
      steward: queryKeys.stewardAnswerAdditions(1, 'pending'),
      otherLifecycle: queryKeys.profileLifecycle('bob', { filter: 'proposed', search: '', page: 0 }),
      market: queryKeys.marketDetails(7),
      creatorCredit: queryKeys.userCredit('alice'),
      feed: queryKeys.feed({ status: 'active' }),
      otherMarket: queryKeys.marketDetails(8),
      otherCredit: queryKeys.userCredit('bob'),
      users: queryKeys.adminUsers({ limit: 250 }),
    };
    Object.values(keys).forEach((key) => client.setQueryData(key, { ok: true }));

    await invalidateAfterReview(client, { marketIds: [7], usernames: ['alice'], feeds: true });

    const stale = (key: QueryKey) => client.getQueryState(key)!.isInvalidated;
    expect([keys.queue, keys.counts, keys.steward, keys.otherLifecycle, keys.market, keys.creatorCredit, keys.feed].map(stale))
      .toEqual([true, true, true, true, true, true, true]);
    expect([keys.otherMarket, keys.otherCredit, keys.users].map(stale)).toEqual([false, false, false]);
  });
});
