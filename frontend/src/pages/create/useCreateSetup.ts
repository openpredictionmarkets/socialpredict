import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { marketTagsQuery, setupQuery } from '../../api/setupQueries';
import type { MarketTagsResponse } from '../../api/types';

const defaultMultipleChoicePolicy = {
  addAnswerCost: 2,
  softAnswerReviewThreshold: 12,
  hardAnswerSafetyCap: 50,
};

const NO_TAGS: MarketTagsResponse['tags'] = [];
const selectTags = (data: MarketTagsResponse) => data.tags || NO_TAGS;

// The create cost, the multiple-choice policy and the tags to pick from. A failed setup load keeps the defaults:
// the backend still enforces the cost.
export const useCreateSetup = () => {
  const { data: setup } = useQuery(setupQuery());
  const { data: marketTags = NO_TAGS } = useQuery({ ...marketTagsQuery(), select: selectTags });
  const incentives = setup?.marketincentives;
  const marketCreationCost = incentives?.createMarketCost ?? null;
  const groupPolicy = incentives?.multipleChoiceBinary;
  const multipleChoicePolicy = useMemo(() => ({ ...defaultMultipleChoicePolicy, ...(groupPolicy || {}) }), [groupPolicy]);

  return { marketCreationCost, multipleChoicePolicy, marketTags };
};
