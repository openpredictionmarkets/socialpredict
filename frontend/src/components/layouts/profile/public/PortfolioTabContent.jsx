import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../../../../config';
import { useAuth } from '../../../../helpers/AuthContent';
import { formatDateTime, formatNumber, formatRelative } from '../../../../utils/format';
import { LoginGate, PanelState, RangePager, StatGrid } from '../ProfileKit';

const PAGE_SIZE = 20;
const PortfolioTabContent = ({ username }) => {
    const [positions, setPositions] = useState([]);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const { isLoggedIn, token } = useAuth();

    useEffect(() => {
        setPage(0);
    }, [username]);

    useEffect(() => {
        const fetchPositions = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetch(`${API_URL}/v0/portfolio/${username}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    },
                });
                if (response.ok) {
                    const data = await response.json();
                    setPositions(data.portfolioItems || []);
                    setPage(0);
                } else {
                    throw new Error(`Error fetching portfolio: ${response.statusText}`);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (username && token) {
            fetchPositions();
        } else {
            setPositions([]);
            setError(null);
            setLoading(false);
        }
    }, [username, token]);

    if (!loading && !error && !isLoggedIn) return <LoginGate what='this portfolio' />;

    const start = page * PAGE_SIZE;
    const visiblePositions = positions.slice(start, start + PAGE_SIZE);
    const hasNextPage = start + PAGE_SIZE < positions.length;
    const sum = (key) => positions.reduce((total, pos) => total + (Number(pos[key]) || 0), 0);

    return (
        <PanelState loading={loading} loadingLabel='Loading portfolio' error={error && `Could not load the portfolio. ${error}`} empty={!positions || positions.length === 0} emptyText='No open positions.'>
            <div className='space-y-5'>
                <StatGrid
                    items={[
                        { label: 'Markets', value: formatNumber(positions.length) },
                        { label: 'Yes shares', value: formatNumber(sum('yesSharesOwned')) },
                        { label: 'No shares', value: formatNumber(sum('noSharesOwned')) },
                        { label: 'Total shares', value: formatNumber(sum('yesSharesOwned') + sum('noSharesOwned')) },
                    ]}
                />
                <section aria-label='Positions by market' className='overflow-hidden rounded-2xl border border-border-subtle bg-surface-1'>
                    <ul className='divide-y divide-border-subtle'>
                        {visiblePositions.map((position, index) => (
                            <li key={position.marketId || index}>
                                <Link to={`/markets/${position.marketId}`} className='flex items-center gap-4 px-5 py-4 transition-colors hover:bg-surface-2'>
                                    <span className='min-w-0 flex-1'>
                                        <span className='line-clamp-2 text-body-sm font-semibold text-fg sm:text-body'>{position.questionTitle || 'Unknown market'}</span>
                                        {position.lastBetPlaced && (
                                            <time dateTime={position.lastBetPlaced} title={formatDateTime(position.lastBetPlaced)} className='text-caption tabular text-fg-muted'>
                                                Last trade {formatRelative(position.lastBetPlaced)}
                                            </time>
                                        )}
                                    </span>
                                    <span className='flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center'>
                                        {position.yesSharesOwned > 0 && <span className='rounded-md bg-yes/15 px-2 py-1 text-caption font-semibold tabular text-yes'>Yes · {formatNumber(position.yesSharesOwned)}</span>}
                                        {position.noSharesOwned > 0 && <span className='rounded-md bg-no/15 px-2 py-1 text-caption font-semibold tabular text-no'>No · {formatNumber(position.noSharesOwned)}</span>}
                                        {!(position.yesSharesOwned > 0) && !(position.noSharesOwned > 0) && <span className='text-caption text-fg-muted'>—</span>}
                                    </span>
                                    <span className='sr-only'>shares</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </section>
                <RangePager
                    label='Portfolio'
                    start={start}
                    count={visiblePositions.length}
                    total={positions.length}
                    hasPrevious={page > 0}
                    hasNext={hasNextPage}
                    onPrevious={() => setPage((current) => Math.max(0, current - 1))}
                    onNext={() => setPage((current) => current + 1)}
                />
            </div>
        </PanelState>
    );
};

export default PortfolioTabContent;
