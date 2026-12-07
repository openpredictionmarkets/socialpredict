import { apiRequest, authenticatedApiRequest } from './httpClient';
import type { AdminMarketTag, AdminMarketTagsResponse, MarketTagsResponse } from './types';

// The admin form's fields; the backend validates them. Deactivating a tag also needs confirmDeactivate.
export type MarketTagInput = Partial<Pick<AdminMarketTag, 'slug' | 'displayName' | 'description' | 'colorKey' | 'sortOrder' | 'isActive'>> & { confirmDeactivate?: boolean };

const tagReasonMessages = {
  AUTHORIZATION_DENIED: 'Only admins can manage market tags.',
  INVALID_REQUEST: 'Check the tag fields and try again.',
  VALIDATION_FAILED: 'Check the tag fields and try again.',
};

export const listMarketTags = () => apiRequest<MarketTagsResponse>('/v0/market-tags', {
  fallbackMessage: 'Unable to load market tags.',
});

export const listAdminMarketTags = ({ token, includeInactive = true }: { token?: string | null; includeInactive?: boolean }) => authenticatedApiRequest<AdminMarketTagsResponse>(
  `/v0/admin/market-tags?includeInactive=${includeInactive ? 'true' : 'false'}`,
  {
    authToken: token,
    fallbackMessage: 'Unable to load market tags.',
    reasonMessages: tagReasonMessages,
  },
);

export const createAdminMarketTag = ({ token, tag }: { token?: string | null; tag: MarketTagInput }) => authenticatedApiRequest<AdminMarketTag>('/v0/admin/market-tags', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(tag),
  authToken: token,
  fallbackMessage: 'Unable to create market tag.',
  reasonMessages: tagReasonMessages,
});

export const updateAdminMarketTag = ({ token, slug, tag }: { token?: string | null; slug: string; tag: MarketTagInput }) => authenticatedApiRequest<AdminMarketTag>(`/v0/admin/market-tags/${slug}`, {
  method: 'PATCH',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(tag),
  authToken: token,
  fallbackMessage: 'Unable to update market tag.',
  reasonMessages: tagReasonMessages,
});
