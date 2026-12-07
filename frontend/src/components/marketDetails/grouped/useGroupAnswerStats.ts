import { useMemo } from 'react';
import { MAX_SERIES, answerProbability } from '../../charts/GroupedMarketChart';
import { historyFromDetails } from '../../markets/MarketKit';
import { summarizeGroupedResolutions } from '../../../helpers/marketGroups';
import { answerLabelFor, toNumber, uniqueGroupedAmendments, uniqueTagsBySlug } from './groupAnswers';
import type { GroupAnswer } from './groupAnswers';

// Everything the grouped page shows that is derived from its answers alone.
export const useGroupAnswerStats = (answers: GroupAnswer[], groupCreatedAt: string | undefined) => {
  const tags = useMemo(() => uniqueTagsBySlug(answers), [answers]);
  const aggregate = useMemo(
    () => ({
      users: Math.max(0, ...answers.map((a) => toNumber(a?.summary?.numUsers ?? a?.market?.numUsers))),
      volume: answers.reduce((sum, a) => sum + toNumber(a?.summary?.totalVolume ?? a?.market?.totalVolume), 0),
      dust: answers.reduce((sum, a) => sum + toNumber(a?.summary?.marketDust ?? a?.market?.marketDust), 0),
    }),
    [answers]
  );
  const descriptionAmendments = useMemo(() => uniqueGroupedAmendments(answers), [answers]);
  const resolutionSummary = useMemo(
    () =>
      summarizeGroupedResolutions(
        answers.map((a) => ({
          marketId: a.marketId,
          answerLabel: answerLabelFor(a),
          isResolved: Boolean(a?.market?.market?.isResolved),
          resolutionResult: a?.market?.market?.resolutionResult,
        }))
      ),
    [answers]
  );
  // Chart colours go to the leading answers by chance, so the list can reuse them.
  const seriesIndexById = useMemo(() => {
    const ranked = [...answers].sort((a, b) => answerProbability(b) - answerProbability(a)).slice(0, MAX_SERIES);
    return new Map(ranked.map((a, i) => [Number(a.marketId), i]));
  }, [answers]);
  const chartSeries = useMemo(
    () =>
      [...answers]
        .sort((x, y) => answerProbability(y) - answerProbability(x))
        .slice(0, MAX_SERIES)
        .map((a) => ({
          label: answerLabelFor(a),
          history: historyFromDetails({
            probabilityChanges: a.probabilityChanges,
            market: { createdAt: groupCreatedAt || a?.market?.market?.createdAt, initialProbability: a?.market?.market?.initialProbability ?? a.probabilityChanges?.[0]?.probability },
          }),
        }))
        .filter((x) => x.history.length > 1),
    [answers, groupCreatedAt]
  );
  return { tags, aggregate, descriptionAmendments, resolutionSummary, seriesIndexById, chartSeries };
};
