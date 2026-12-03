import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { API_URL } from '../../../../config';
import { useAuth } from '../../../../helpers/AuthContent';
import { ActivityTable, Cell } from '../../../activity/ActivityKit';
import { formatDateTime, formatNumber, formatRelative } from '../../../../utils/format';
import { LoginGate, PanelState, RangePager, StatGrid } from '../ProfileKit';

const PAGE_SIZE = 20;
const COLUMNS = [
    { key: 'market', label: 'Market' },
    { key: 'yes', label: 'Yes', className: 'w-16 text-right sm:w-20' },
    { key: 'no', label: 'No', className: 'w-16 text-right sm:w-20' },
    { key: 'last', label: 'Last trade', className: 'hidden w-28 text-right sm:table-cell' },
];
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
                <ActivityTable caption='Positions by market' columns={COLUMNS}>
                    {visiblePositions.map((position, index) => (
                        <tr key={position.marketId || index}>
                            <Cell className='min-w-0'>
                                <Link to={`/markets/${position.marketId}`} className='line-clamp-2 rounded-sm font-medium text-fg underline-offset-2 hover:underline'>
                                    {position.questionTitle || 'Unknown market'}
                                </Link>
                            </Cell>
                            <Cell className={`text-right tabular ${position.yesSharesOwned > 0 ? 'font-semibold text-yes' : 'text-fg-muted'}`}>
                                {position.yesSharesOwned > 0 ? formatNumber(position.yesSharesOwned) : '–'}
                            </Cell>
                            <Cell className={`text-right tabular ${position.noSharesOwned > 0 ? 'font-semibold text-no' : 'text-fg-muted'}`}>
                                {position.noSharesOwned > 0 ? formatNumber(position.noSharesOwned) : '–'}
                            </Cell>
                            <Cell className='hidden text-right text-fg-muted sm:table-cell'>
                                {position.lastBetPlaced && (
                                    <time dateTime={position.lastBetPlaced} title={formatDateTime(position.lastBetPlaced)} className='tabular'>
                                        {formatRelative(position.lastBetPlaced)}
                                    </time>
                                )}
                            </Cell>
                        </tr>
                    ))}
                </ActivityTable>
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
