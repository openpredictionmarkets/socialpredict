import type { ReactNode } from 'react';
import type { SaleProjectionDetails, SellQuote } from '../../../api/types';
import type { QuoteError, Side } from './saleShares';

interface SaleQuotePanelProps {
    quote: SellQuote | null;
    quoteError: QuoteError;
    isLoading: boolean;
    selectedOutcome: Side | null;
    onSelectAmount: (amount: number) => void;
}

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
