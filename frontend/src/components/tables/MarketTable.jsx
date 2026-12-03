import React from 'react';
import MarketList from '../markets/MarketList';

// Kept for existing imports; the list layout works at every width.
const MarketTable = ({ markets }) => <MarketList markets={markets} />;

export default MarketTable;
