import { useQuery } from '@tanstack/react-query';
import { getJson } from '../api/queryFetch';
import { queryKeys } from '../api/queryKeys';
import type { FrontendSetup } from '../api/types';

const defaultFrontendConfig: FrontendSetup = {
  charts: { sigFigs: 2 },
  game: { mode: 'moderator' },
  marketGroups: {
    multipleChoiceBinary: {
      addAnswerCost: 2,
      softAnswerReviewThreshold: 12,
      hardAnswerSafetyCap: 50,
    },
  },
};

// Partial: an older backend may leave out a section, and each one falls back to the defaults.
const withDefaults = (data: Partial<FrontendSetup>): FrontendSetup => ({
  ...defaultFrontendConfig,
  ...data,
  charts: { ...defaultFrontendConfig.charts, ...(data.charts || {}) },
  game: { ...defaultFrontendConfig.game, ...(data.game || {}) },
  marketGroups: {
    ...defaultFrontendConfig.marketGroups,
    ...(data.marketGroups || {}),
    multipleChoiceBinary: {
      ...defaultFrontendConfig.marketGroups.multipleChoiceBinary,
      ...(data.marketGroups?.multipleChoiceBinary || {}),
    },
  },
});

// Server setup changes only on deploy, so one fetch per session is enough.
const useFrontendConfig = () => {
  const query = useQuery({
    queryKey: queryKeys.frontendConfig(),
    queryFn: ({ signal }) => getJson<Partial<FrontendSetup>>('/v0/setup/frontend', { signal, fallbackMessage: 'Unable to load frontend config.' }).then(withDefaults),
    staleTime: Infinity,
  });

  return {
    frontendConfig: query.data ?? defaultFrontendConfig,
    loading: query.isLoading,
    error: query.error ? query.error.message || 'Unable to load frontend config.' : '',
  };
};

export default useFrontendConfig;
