import React, { useEffect, useState } from 'react';
import { apiRequest } from '../../../../api/httpClient';
import { useAuth } from '../../../../helpers/AuthContent';
import { LoginGate, PanelState, RangePager } from '../ProfileKit';
import MarketLifecycleTable, { groupLifecycleMarketRows } from '../MarketLifecycleTable';

const PAGE_SIZE = 20;
const OwnedMarketsTabContent = ({ username }) => {
    const { isLoggedIn, token } = useAuth();
    const [markets, setMarkets] = useState([]);
    const [totalMarkets, setTotalMarkets] = useState(0);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        setPage(0);
    }, [username]);

    useEffect(() => {
        let ignore = false;

        const fetchOwnedMarkets = async () => {
            setLoading(true);
            setError(null);
            try {
                const params = new URLSearchParams({
                    limit: String(PAGE_SIZE),
                    offset: String(page * PAGE_SIZE),
                });
                const data = await apiRequest(`/v0/users/${username}/owned-markets?${params.toString()}`, {
                    authenticated: true,
                    authToken: token,
                    fallbackMessage: 'Error fetching owned markets',
                });
                if (!ignore) {
                    const rows = groupLifecycleMarketRows(data.markets || []);
                    setMarkets(rows);
                    setTotalMarkets(Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length);
                }
            } catch (err) {
                if (!ignore) {
                    setError(err.message);
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        };

        if (username && token) {
            fetchOwnedMarkets();
        } else {
            setMarkets([]);
            setTotalMarkets(0);
            setError(null);
            setLoading(false);
        }

        return () => {
            ignore = true;
        };
    }, [username, token, page]);

    if (!loading && !isLoggedIn) return <LoginGate what='owned markets' />;

    const start = page * PAGE_SIZE;
    const visibleMarkets = markets;
    const hasNextPage = start + visibleMarkets.length < totalMarkets;

    return (
        <PanelState loading={loading} loadingLabel='Loading markets' error={error && `Could not load owned markets. ${error}`}>
            <div className='space-y-4'>
                <MarketLifecycleTable markets={visibleMarkets} emptyMessage='This player has not created or stewarded any markets.' showCreator showSteward />
                <RangePager
                    label='Owned markets'
                    start={start}
                    count={visibleMarkets.length}
                    total={totalMarkets}
                    hasPrevious={page > 0}
                    hasNext={hasNextPage}
                    onPrevious={() => setPage((current) => Math.max(0, current - 1))}
                    onNext={() => setPage((current) => current + 1)}
                />
            </div>
        </PanelState>
    );
};

export default OwnedMarketsTabContent;
