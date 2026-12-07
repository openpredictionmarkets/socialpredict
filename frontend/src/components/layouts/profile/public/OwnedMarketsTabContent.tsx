import React, { useEffect, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getJson } from '../../../../api/queryFetch';
import { queryKeys } from '../../../../api/queryKeys';
import { useAuth } from '../../../../helpers/AuthContent';
import { LoginGate, PanelState, RangePager } from '../ProfileKit';
import MarketLifecycleTable, { groupLifecycleMarketRows } from '../MarketLifecycleTable';
import type { OwnedMarketsResponse } from '../../../../api/types';
import type { LifecycleRow } from '../MarketLifecycleTable';

const PAGE_SIZE = 20;
const OwnedMarketsTabContent = ({ username }: { username: string }) => {
    const { isLoggedIn, token } = useAuth();
    const [page, setPage] = useState(0);
    const query = useQuery<{ rows: LifecycleRow[]; total: number }>({
        queryKey: queryKeys.ownedMarkets(username, page),
        queryFn: ({ signal }) => {
            const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(page * PAGE_SIZE) });
            return getJson<OwnedMarketsResponse>(`/v0/users/${username}/owned-markets?${params.toString()}`, { signal, token, fallbackMessage: 'Error fetching owned markets' })
                .then((data) => {
                    const rows = groupLifecycleMarketRows(data.markets || []);
                    return { rows, total: Number.isFinite(Number(data.total)) ? Number(data.total) : rows.length };
                });
        },
        enabled: Boolean(username && token),
        placeholderData: keepPreviousData,
    });
    const markets = query.data?.rows ?? [];
    const totalMarkets = query.data?.total ?? 0;
    const loading = query.isLoading;
    const error = query.error?.message ?? null;

    useEffect(() => {
        setPage(0);
    }, [username]);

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
