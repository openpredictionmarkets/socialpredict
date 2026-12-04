import React, { useState, useEffect, useMemo } from 'react';
import LoadingSpinner from '../../loaders/LoadingSpinner';
import { AmountField, InlineAlert, OutcomePicker, SummaryRow } from '../../trade/TradeFields';
import { CoinAmount } from '../../ui/Market';
import { toast } from '../../ui/Toast';
import { formatNumber } from '../../../utils/format';
import {
    fetchSaleQuote,
    NO_SELLABLE_SHARES_MESSAGE,
    submitSale,
    useAfterTrade,
    useTradingFees,
    useUserShares,
} from './TradeUtils';
import { useMarketLabels } from '../../../hooks/useMarketLabels';
import type { ReactNode } from 'react';
import type { AmountChange } from '../../trade/TradeFields';
import type { ApiError, SaleProjectionDetails, SellQuote, SellResponse, UserPosition } from '../../../api/types';
import type { LabelSource } from '../../../utils/labelMapping';

type Side = 'YES' | 'NO';
type QuoteError = Pick<ApiError, 'message' | 'details'> | string | null;

// The position as the backend sends it (PascalCase holdings, camelCase sellable fields); either casing is read.
type ShareSource = Partial<UserPosition> & {
    noSharesOwned?: number;
    yesSharesOwned?: number;
    value?: number;
    NoSellableShares?: number;
    YesSellableShares?: number;
    NoSellableValue?: number;
    YesSellableValue?: number;
};

interface Shares {
    noSharesOwned: number;
    yesSharesOwned: number;
    value: number;
    noSellableShares?: number;
    yesSellableShares?: number;
    noSellableValue: number;
    yesSellableValue: number;
}

interface SellSharesLayoutProps {
    marketId: string | number;
    market?: (NonNullable<LabelSource> & { marketGroup?: { id?: string | number | null } | null }) | null;
    token: string | null | undefined;
    onTransactionSuccess?: () => void;
}

interface SaleQuotePanelProps {
    quote: SellQuote | null;
    quoteError: QuoteError;
    isLoading: boolean;
    selectedOutcome: Side | null;
    onSelectAmount: (amount: number) => void;
}

const SellSharesLayout = ({ marketId, market, token, onTransactionSuccess }: SellSharesLayoutProps) => {
    const [sellAmount, setSellAmount] = useState(1);
    const [selectedOutcome, setSelectedOutcome] = useState<Side | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [saleQuote, setSaleQuote] = useState<SellQuote | null>(null);
    const [quoteError, setQuoteError] = useState<QuoteError>(null);
    const [isQuoteLoading, setIsQuoteLoading] = useState(false);
    const [actionError, setActionError] = useState('');
    
    const { data: feeData = null, isLoading } = useTradingFees(token);
    const sharesQuery = useUserShares(marketId, token);
    const sharesLoading = sharesQuery.isLoading;
    const shares = useMemo(() => normalizeShares(sharesQuery.data), [sharesQuery.data]);
    const sharesNotice = sharesQuery.error
        ? sharesQuery.error.message || NO_SELLABLE_SHARES_MESSAGE
        : sharesQuery.data && !(Number(shares.yesSellableValue) > 0 || Number(shares.noSellableValue) > 0)
            ? NO_SELLABLE_SHARES_MESSAGE
            : '';
    const afterTrade = useAfterTrade(marketId, market);

    // Get custom labels for this market
    const { yesLabel, noLabel } = useMarketLabels(market);
    const showFeeSection = !isLoading && Number(feeData?.sellSharesFee) > 0;
    const positionValue = Math.max(0, Number(shares.value) || 0);
    const selectedSellableValue = selectedOutcome === 'YES'
        ? Math.max(0, Number(shares.yesSellableValue) || 0)
        : Math.max(0, Number(shares.noSellableValue) || 0);
    const outcomeIsSellable = (outcome: Side) => outcome === 'YES'
        ? Number(shares.yesSellableValue) > 0
        : Number(shares.noSellableValue) > 0;

    // Each fresh read of the position (first load, or after a trade) resets the form to the side the user holds.
    useEffect(() => {
        if (!token) {
            setSaleQuote(null);
            setQuoteError(null);
        }
        if (shares.noSharesOwned > 0 && shares.yesSharesOwned === 0) {
            setSelectedOutcome('NO');
            setSellAmount(defaultSaleAmount());
        } else if (shares.yesSharesOwned > 0 && shares.noSharesOwned === 0) {
            setSelectedOutcome('YES');
            setSellAmount(defaultSaleAmount());
        } else {
            setSelectedOutcome(null);
            setSellAmount(1);
        }
    }, [shares, token]);

    const handleSellAmountChange = (event: AmountChange) => {
        const newAmount = parseInt(event.target.value, 10) || 0; // Ensure it defaults to 0 if conversion fails
        if (newAmount < 0) {
            return;
        }
        setSaleQuote(null);
        setQuoteError(null);
        setActionError('');
        setSellAmount(selectedSellableValue > 0 ? Math.min(newAmount, selectedSellableValue) : newAmount);
    };

    const requestSaleQuote = (outcomeOverride?: Side | null, amountOverride = sellAmount) => {
        const outcomeToUse = outcomeOverride || selectedOutcome;
        if (!outcomeToUse) {
            setActionError('Choose which shares to sell.');
            return Promise.resolve(null);
        }

        const saleData = {
            marketId,
            outcome: outcomeToUse,
            amount: amountOverride,
        };

        setSelectedOutcome(outcomeToUse);
        setIsQuoteLoading(true);
        setQuoteError(null);

        return fetchSaleQuote(saleData, token)
            .then((quote) => {
                setSaleQuote(quote);
                return quote;
            })
            .catch((error: ApiError) => {
                setSaleQuote(null);
                setQuoteError(error);
                return null;
            })
            .finally(() => {
                setIsQuoteLoading(false);
            });
    };

    const handleSaleSubmission = (outcomeOverride?: Side | null) => {
        const outcomeToUse = outcomeOverride || selectedOutcome;
        if (!outcomeToUse) {
            setActionError('Choose which shares to sell.');
            return;
        }

        const saleData = {
            marketId: marketId,
            outcome: outcomeToUse,
            amount: sellAmount,
        };

        setIsSubmitting(true);
        setActionError('');
        fetchSaleQuote(saleData, token)
            .then((quote) => {
                setSaleQuote(quote);
                if (!quote.allowed) {
                    setActionError(quote.message || 'This sale is not allowed. Try a different amount.');
                    setIsSubmitting(false);
                    return;
                }

                submitSale(
                    saleData,
                    token,
                    (data) => {
                        toast(buildSaleSuccessMessage(data));
                        setSelectedOutcome(null);
                        setSellAmount(1);
                        setIsSubmitting(false);
                        afterTrade();
                        onTransactionSuccess?.();
                    },
                    (error) => {
                        setQuoteError(error);
                        setIsSubmitting(false);
                    }
                );
            })
            .catch((error: ApiError) => {
                setQuoteError(error);
                setIsSubmitting(false);
            });
    };

    const isActionDisabled = sharesLoading || isSubmitting || isQuoteLoading;
    const hasOwnedShares = shares.noSharesOwned > 0 || shares.yesSharesOwned > 0;
    const sellUnavailableNotice = sharesNotice;
    const sellableOutcomes = (['YES', 'NO'] as const).filter((o) => (o === 'YES' ? shares.yesSharesOwned : shares.noSharesOwned) > 0 && outcomeIsSellable(o));
    const activeOutcome = selectedOutcome || (sellableOutcomes.length === 1 ? sellableOutcomes[0] : null);
    const activeLabel = activeOutcome === 'NO' ? noLabel : yesLabel;

    if (!token) {
        return <p className="text-center text-body-sm text-fg-secondary">Log in to see and sell your shares.</p>;
    }

    if (sharesLoading) {
        return <LoadingSpinner label="Loading your shares" />;
    }

    if (!hasOwnedShares) {
        return (
            <div className="py-6 text-center">
                <p className="text-body-sm font-semibold text-fg">No shares to sell</p>
                <p className="mt-1 text-body-sm text-fg-muted">{sellUnavailableNotice && sellUnavailableNotice !== NO_SELLABLE_SHARES_MESSAGE ? sellUnavailableNotice : 'Shares you buy in this market appear here.'}</p>
            </div>
        );
    }

    return (
        <form
            className="space-y-5"
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                if (activeOutcome) {
                    setSelectedOutcome(activeOutcome);
                    handleSaleSubmission(activeOutcome);
                } else {
                    setActionError('Choose which shares to sell.');
                }
            }}
        >
            <dl className="space-y-1.5 text-body-sm">
                {shares.yesSharesOwned > 0 && <SummaryRow label={`${yesLabel} shares`}>{formatNumber(shares.yesSharesOwned)}</SummaryRow>}
                {shares.noSharesOwned > 0 && <SummaryRow label={`${noLabel} shares`}>{formatNumber(shares.noSharesOwned)}</SummaryRow>}
                <SummaryRow label="Position value"><CoinAmount value={positionValue} /></SummaryRow>
                {(shares.noSellableValue > 0 || shares.yesSellableValue > 0) && (
                    <SummaryRow label="Sellable now" strong>
                        <CoinAmount value={selectedSellableValue || Math.max(shares.noSellableValue, shares.yesSellableValue)} />
                    </SummaryRow>
                )}
            </dl>
            {sellUnavailableNotice && <InlineAlert tone="warning">{sellUnavailableNotice}</InlineAlert>}
            {sellableOutcomes.length > 0 && (
                <>
                    {sellableOutcomes.length > 1 && (
                        <OutcomePicker
                            legend="Sell"
                            value={selectedOutcome}
                            onChange={(o) => {
                                setSelectedOutcome(o);
                                setSaleQuote(null);
                                setQuoteError(null);
                                setActionError('');
                            }}
                            yesLabel={yesLabel}
                            noLabel={noLabel}
                            extra={{ YES: `${formatNumber(shares.yesSharesOwned)} shares`, NO: `${formatNumber(shares.noSharesOwned)} shares` }}
                        />
                    )}
                    <AmountField
                        label="Sale amount"
                        value={sellAmount}
                        onChange={handleSellAmountChange}
                        max={selectedSellableValue || undefined}
                        disabled={isActionDisabled}
                        quickAdds={[]}
                        hint={selectedSellableValue > 0 ? `Up to ${formatNumber(selectedSellableValue)} credits can be sold now.` : undefined}
                    />
                    <SaleQuotePanel
                        quote={saleQuote}
                        quoteError={quoteError}
                        isLoading={isQuoteLoading}
                        selectedOutcome={selectedOutcome}
                        onSelectAmount={(amount) => {
                            setSellAmount(amount);
                            requestSaleQuote(selectedOutcome, amount);
                        }}
                    />
                    {// showFeeSection implies the fees loaded.
                    showFeeSection && (
                        <dl className="text-body-sm">
                            <SummaryRow label="Trading fee"><CoinAmount value={feeData!.sellSharesFee} /></SummaryRow>
                        </dl>
                    )}
                    {actionError && <InlineAlert>{actionError}</InlineAlert>}
                    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                        <button
                            type="button"
                            className="btn btn-lg btn-secondary"
                            disabled={isActionDisabled || !activeOutcome}
                            onClick={() => requestSaleQuote(activeOutcome)}
                        >
                            {isQuoteLoading ? 'Previewing…' : 'Preview'}
                        </button>
                        <button
                            type="submit"
                            disabled={isActionDisabled || !activeOutcome}
                            className={`btn btn-lg ${activeOutcome === 'NO' ? 'btn-no' : activeOutcome === 'YES' ? 'btn-yes' : 'btn-secondary'}`}
                        >
                            <span className="truncate">{isSubmitting ? 'Selling…' : activeOutcome ? `Sell ${activeLabel}` : 'Choose shares'}</span>
                        </button>
                    </div>
                </>
            )}
        </form>
    );
};

const normalizeShares = (data: ShareSource | ShareSource[] | null | undefined): Shares => {
    if (!data) {
        return { noSharesOwned: 0, yesSharesOwned: 0, value: 0, noSellableValue: 0, yesSellableValue: 0 };
    }
    if (Array.isArray(data)) {
        return normalizeShares(data[0]);
    }

    return {
        noSharesOwned: data.noSharesOwned ?? data.NoSharesOwned ?? 0,
        yesSharesOwned: data.yesSharesOwned ?? data.YesSharesOwned ?? 0,
        value: data.value ?? data.Value ?? 0,
        noSellableShares: data.noSellableShares ?? data.NoSellableShares ?? 0,
        yesSellableShares: data.yesSellableShares ?? data.YesSellableShares ?? 0,
        noSellableValue: data.noSellableValue ?? data.NoSellableValue ?? 0,
        yesSellableValue: data.yesSellableValue ?? data.YesSellableValue ?? 0,
    };
};

const defaultSaleAmount = () => {
    return 1;
};

const buildSaleSuccessMessage = (data: SellResponse) => {
    const dust = Number(data?.dust) || 0;
    const netProceeds = Number(data?.netProceeds ?? data?.saleValue) || 0;
    const base = `Sale successful! Sold ${data.sharesSold} shares and credited ${netProceeds} credits.`;
    if (dust <= 0) {
        return base;
    }
    return `${base} Dust assessed: ${dust} credit${dust === 1 ? '' : 's'} retained by the market due to whole-share rounding.`;
};

export const SaleQuotePanel = ({ quote, quoteError, isLoading, selectedOutcome, onSelectAmount }: SaleQuotePanelProps) => {
    if (!selectedOutcome && !quoteError && !isLoading) {
        return null;
    }

    if (isLoading) {
        return <p className="text-body-sm text-fg-muted" role="status">Calculating sale preview…</p>;
    }

    if (quoteError) {
        const message = typeof quoteError === 'string' ? quoteError : quoteError.message;
        // A failed sale projection carries its figures as details.
        const details = typeof quoteError === 'object' ? (quoteError.details as Partial<SaleProjectionDetails> | null | undefined) : null;
        return (
            <div
                role="alert"
                className="rounded-md border border-no/40 bg-no-subtle px-3 py-2.5 text-body-sm text-fg"
                data-testid="sale-quote-error"
            >
                <p>{message}</p>
                <ProjectionErrorDetails details={details} />
            </div>
        );
    }

    if (!quote) {
        return null;
    }

    const coverageLabel = Math.round((Number(quote.dustCapCoverage) || 0) * 100);

    return (
        <section aria-label="Sale preview" className={`rounded-md border px-3 py-3 text-body-sm ${quote.allowed ? 'border-border-subtle bg-surface-2' : 'border-warning/40 bg-warning-subtle'}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
                <h3 className="font-semibold text-fg">Sale preview</h3>
                <span className={quote.allowed ? 'chip chip-yes' : 'chip chip-warning'}>{quote.allowed ? 'Allowed' : 'Adjust amount'}</span>
            </div>
            <dl className="space-y-1.5">
                <QuoteMetric label="Sale order" value={quote.requestedCredits} />
                <QuoteMetric label="Credits received" value={quote.netProceeds ?? quote.saleValue} strong />
                <QuoteMetric label="Shares sold" value={quote.sharesSold} />
                <QuoteMetric label="Dust fee" value={`${quote.dust} / ${quote.maxDust}`} />
                <QuoteMetric label="Value per share" value={quote.valuePerShare} />
                <QuoteMetric label="Dust coverage" value={`${coverageLabel}%`} />
            </dl>
            {quote.message && <p className="mt-3 text-caption text-fg-secondary">{quote.message}</p>}
            <p className="mt-1 text-caption text-fg-muted">
                For information only. Dust fees can change when trading volume is high.
            </p>
            {// Unset suggestions compare as false, so the map below always has a list.
            !quote.allowed && quote.suggestedAmounts?.length! > 0 && (
                <div className="mt-3">
                    <p className="mb-2 text-caption font-semibold text-fg-secondary">Try a valid amount</p>
                    <div className="flex flex-wrap gap-2">
                        {quote.suggestedAmounts!.map((amount) => (
                            <button type="button" key={amount} onClick={() => onSelectAmount(amount)} className="btn btn-sm btn-secondary tabular">
                                {amount}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
};

export const ProjectionErrorDetails = ({ details }: { details?: Partial<SaleProjectionDetails> | null }) => {
    if (!details) {
        return null;
    }

    const rows = ([
        ['Position Value', details.positionValue],
        ['Nominal Unlocked Value', details.nominalUnlockedValue],
        ['Currently Executable Sale Value', details.executableSaleValue],
    ] as Array<[string, number | undefined]>).filter(([, value]) => value !== undefined && value !== null);

    if (rows.length === 0) {
        return null;
    }

    return (
        <div className="mt-3 space-y-2" data-testid="projection-error-details">
            {details.hint && (
                <details className="rounded-sm bg-surface-1/60 px-3 py-2">
                    <summary className="cursor-pointer text-body-sm font-semibold text-fg">
                        More info
                    </summary>
                    <p className="mt-2 text-caption text-fg-secondary">{details.hint}</p>
                </details>
            )}
            <dl className="space-y-2">
                {rows.map(([label, value]) => (
                    <div
                        key={label}
                        data-testid={`projection-error-detail-${label.toLowerCase().replace(/\s+/g, '-')}`}
                        className="flex items-start justify-between gap-3 rounded-sm bg-surface-1/60 px-3 py-2"
                    >
                        <dt className="min-w-0 break-words text-caption text-fg-secondary">
                            {label}
                        </dt>
                        <dd className="shrink-0 text-right font-semibold tabular">{value}</dd>
                    </div>
                ))}
            </dl>
        </div>
    );
};

const QuoteMetric = ({ label, value, strong = false }: { label: string; value: ReactNode; strong?: boolean }) => (
    <div className="flex items-baseline justify-between gap-3">
        <dt className="text-fg-muted">{label}</dt>
        <dd className={`tabular ${strong ? 'font-semibold text-fg' : 'text-fg-secondary'}`}>{value}</dd>
    </div>
);

export default SellSharesLayout;
