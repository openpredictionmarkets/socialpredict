import { useId } from 'react';
import { answerProbability } from '../../charts/GroupedMarketChart';
import TradeTabs from '../../tabs/TradeTabs';
import { ClosedTicket } from '../DetailKit';
import { formatProbability } from '../../../utils/format';
import { answerLabelFor, isOpenForTrading } from './groupAnswers';
import type { Market } from '../../../api/types';
import type { GroupAnswer, Side } from './groupAnswers';

interface GroupedTradePanelProps {
  answers: GroupAnswer[];
  selectedId: number;
  onSelect: (id: number) => void;
  outcome: Side | null;
  token: string | null | undefined;
  onTransactionSuccess: () => void;
}

export const GroupedTradePanel = ({ answers, selectedId, onSelect, outcome, token, onTransactionSuccess }: GroupedTradePanelProps) => {
  const selectId = useId();
  const answer = answers.find((a) => Number(a.marketId) === Number(selectedId)) || answers[0];
  if (!answer) return null;
  const market: Partial<Market> = answer?.market?.market || {};
  const open = isOpenForTrading(market);
  return (
    <div data-trade-zone className='space-y-4'>
      <div>
        <label htmlFor={selectId} className='field-label'>
          Answer
        </label>
        <select id={selectId} className='input' value={answer.marketId} onChange={(e) => onSelect(Number(e.target.value))}>
          {answers.map((a) => {
            const m: Partial<Market> = a?.market?.market || {};
            return (
              <option key={a.marketId} value={a.marketId} disabled={!isOpenForTrading(m)}>
                {answerLabelFor(a)} · {formatProbability(answerProbability(a), { open: !m.isResolved })}
                {isOpenForTrading(m) ? '' : ' · closed'}
              </option>
            );
          })}
        </select>
      </div>
      {open ? (
        <TradeTabs
          key={`${answer.marketId}-${outcome || ''}`}
          marketId={answer.marketId}
          market={market}
          token={token}
          initialOutcome={outcome || null}
          currentProbability={answerProbability(answer)}
          onTransactionSuccess={onTransactionSuccess}
        />
      ) : (
        <ClosedTicket>This answer is not open for trading.</ClosedTicket>
      )}
    </div>
  );
};
