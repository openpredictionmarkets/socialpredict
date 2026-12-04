import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/httpClient';
import { listMarketTags } from '../../api/marketTagsApi';
import type { MarketTag, Setup } from '../../api/types';

// The create cost, the multiple-choice policy and the tags to pick from.
export const useCreateSetup = () => {
  const [marketCreationCost, setMarketCreationCost] = useState<number | null>(null);
  const [multipleChoicePolicy, setMultipleChoicePolicy] = useState({
    addAnswerCost: 2,
    softAnswerReviewThreshold: 12,
    hardAnswerSafetyCap: 50,
  });
  const [marketTags, setMarketTags] = useState<MarketTag[]>([]);

  useEffect(() => {
    let ignore = false;

    const loadSetup = async () => {
      try {
        const setup = await apiRequest<Setup>('/v0/setup');
        const cost = setup?.marketincentives?.createMarketCost;
        if (!ignore && cost !== undefined && cost !== null) {
          setMarketCreationCost(cost);
        }
        const groupPolicy = setup?.marketincentives?.multipleChoiceBinary;
        if (!ignore && groupPolicy) {
          setMultipleChoicePolicy((current) => ({
            ...current,
            ...groupPolicy,
          }));
        }
      } catch {
        // The backend still enforces cost; this call only improves the UI.
      }
    };

    loadSetup();
    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    let ignore = false;

    const loadTags = async () => {
      try {
        const data = await listMarketTags();
        if (!ignore) {
          setMarketTags(data.tags || []);
        }
      } catch {
        if (!ignore) {
          setMarketTags([]);
        }
      }
    };

    loadTags();
    return () => {
      ignore = true;
    };
  }, []);

  return { marketCreationCost, multipleChoicePolicy, marketTags };
};
