import React, { useEffect, useState } from 'react';
import { API_URL } from '../../config';
import MarketList, { EmptyState, MarketListSkeleton } from '../markets/MarketList';

// Simple "all markets" list used by the style guide and legacy search page.
function MarketsTable() {
  const [marketsData, setMarketsData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchMarkets = async () => {
      try {
        const response = await fetch(`${API_URL}/v0/markets`);
        if (!response.ok) throw new Error('Failed to fetch markets');
        const data = await response.json();
        setMarketsData(data.markets || []);
      } catch (err) {
        setError(err.message || String(err));
      } finally {
        setLoading(false);
      }
    };
    fetchMarkets();
  }, []);

  if (loading) return <MarketListSkeleton />;
  if (error) return <EmptyState title='Markets could not be loaded'>{error}</EmptyState>;
  return <MarketList markets={marketsData} />;
}

export default MarketsTable;
