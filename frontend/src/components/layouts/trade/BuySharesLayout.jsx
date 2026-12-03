import React, { useEffect, useState } from 'react';
import { submitBet } from './TradeUtils';
import { useMarketLabels } from '../../../hooks/useMarketLabels';
import { fetchTradingFees } from '../../../api/tradeApi';
import { API_URL } from '../../../config';
import { USER_CREDIT_REFRESH_EVENT } from '../../utils/userFinanceTools/FetchUserCredit';
import { AmountField, InlineAlert, OutcomePicker, SummaryRow } from '../../trade/TradeFields';
import LoginModalButton from '../../modals/login/LoginModalClick';
import { toast } from '../../ui/Toast';
import { CoinAmount } from '../../ui/Market';
import { formatProbability } from '../../../utils/format';

// Debounced preview of the market probability after this trade.
const useProjection = (marketId, amount, outcome) => {
  const [state, setState] = useState({ loading: false, value: null, current: null, error: '' });
  useEffect(() => {
    if (!outcome || !(amount > 0)) {
      setState({ loading: false, value: null, current: null, error: '' });
      return undefined;
    }
    let ignore = false;
    setState((s) => ({ ...s, loading: true, error: '' }));
    const id = setTimeout(async () => {
      try {
        const response = await fetch(`${API_URL}/v0/marketprojection/${marketId}/${amount}/${outcome}/`);
        if (!response.ok) throw new Error(response.statusText || 'Projection unavailable');
        const data = await response.json();
        const body = data?.result ?? data;
        const value = body?.projectedProbability;
        const current = body?.currentProbability;
        if (!ignore) setState({ loading: false, value: typeof value === 'number' ? value : null, current: typeof current === 'number' ? current : null, error: '' });
      } catch (err) {
        if (!ignore) setState({ loading: false, value: null, current: null, error: err.message });
      }
    }, 350);
    return () => {
      ignore = true;
      clearTimeout(id);
    };
  }, [marketId, amount, outcome]);
  return state;
};

const BuySharesLayout = ({ marketId, market, token, onTransactionSuccess, initialOutcome = null, currentProbability }) => {
  const [betAmount, setBetAmount] = useState(10);
  const [selectedOutcome, setSelectedOutcome] = useState(initialOutcome);
  const [feeData, setFeeData] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const { yesLabel, noLabel } = useMarketLabels(market);
  const amount = Number(betAmount) || 0;
  const projection = useProjection(marketId, amount, selectedOutcome);

  useEffect(() => {
    setSelectedOutcome(initialOutcome);
  }, [initialOutcome]);

  useEffect(() => {
    if (!token) return;
    fetchTradingFees({ token })
      .then(setFeeData)
      .catch(() => setFeeData(null));
  }, [token]);

  if (!token) {
    return (
      <div className='space-y-3 text-center'>
        <p className='text-body-sm text-fg-secondary'>Log in to trade on this market.</p>
        <LoginModalButton className='btn btn-primary w-full'>Log in to trade</LoginModalButton>
      </div>
    );
  }

  const outcomeLabel = selectedOutcome === 'NO' ? noLabel : yesLabel;
  const canSubmit = Boolean(selectedOutcome) && amount > 0 && !submitting;

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!selectedOutcome) {
      setError('Choose an outcome first.');
      return;
    }
    if (!(amount > 0)) {
      setError('Enter an amount of at least 1.');
      return;
    }
    setError('');
    setSubmitting(true);
    submitBet(
      { marketId, amount, outcome: selectedOutcome },
      token,
      (data) => {
        setSubmitting(false);
        const label = data?.outcome === 'NO' ? noLabel : data?.outcome === 'YES' ? yesLabel : outcomeLabel;
        toast(`Bought ${data?.amount ?? amount} credits of ${label}.`);
        window.dispatchEvent(new Event(USER_CREDIT_REFRESH_EVENT));
        onTransactionSuccess?.();
      },
      (err) => {
        setSubmitting(false);
        setError(err?.message || 'The trade could not be placed. Try again.');
      }
    );
  };

  const initialFee = Number(feeData?.initialBetFee) || 0;
  const buyFee = Number(feeData?.buySharesFee) || 0;

  return (
    <form onSubmit={handleSubmit} className='space-y-5' noValidate>
      <OutcomePicker
        legend='Buy'
        hideLegend
        value={selectedOutcome}
        onChange={(o) => {
          setSelectedOutcome(o);
          setError('');
        }}
        yesLabel={yesLabel}
        noLabel={noLabel}
        probability={currentProbability}
      />
      <AmountField
        value={betAmount}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10);
          setBetAmount(Number.isFinite(n) && n >= 0 ? n : '');
          setError('');
        }}
        disabled={submitting}
      />
      <dl className='space-y-1.5 border-t border-border-subtle pt-4 text-body-sm'>
        <SummaryRow label='Chance after trade'>
          {!selectedOutcome
            ? '—'
            : projection.loading
              ? 'Calculating…'
              : projection.value != null
                ? `${formatProbability(projection.current ?? currentProbability)} → ${formatProbability(projection.value)}`
                : 'Unavailable'}
        </SummaryRow>
        {initialFee > 0 && (
          <SummaryRow label='First trade fee'>
            <CoinAmount value={initialFee} />
          </SummaryRow>
        )}
        {buyFee > 0 && (
          <SummaryRow label='Trading fee'>
            <CoinAmount value={buyFee} />
          </SummaryRow>
        )}
        <SummaryRow label='Total' strong>
          <CoinAmount value={amount + buyFee} />
        </SummaryRow>
      </dl>
      {initialFee > 0 && <p className='-mt-3 text-caption text-fg-muted'>The first trade fee only applies to your first trade on this market.</p>}
      {error && <InlineAlert>{error}</InlineAlert>}
      <button
        type='submit'
        disabled={!canSubmit}
        className={`btn btn-lg w-full ${selectedOutcome === 'NO' ? 'btn-no' : selectedOutcome === 'YES' ? 'btn-yes' : 'btn-secondary'}`}
      >
        <span className='truncate'>{submitting ? 'Placing trade…' : selectedOutcome ? `Buy ${outcomeLabel}` : 'Choose an outcome'}</span>
      </button>
    </form>
  );
};

export default BuySharesLayout;
