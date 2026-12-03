import React, { useState, useEffect } from 'react';
import { API_URL } from '../../../../config';
import { useAuth } from '../../../../helpers/AuthContent';
import { CoinAmount } from '../../../ui/Market';
import { LoginGate, PanelState, StatGrid } from '../ProfileKit';

const sentenceCase = (text) => text.charAt(0) + text.slice(1).toLowerCase();

const MetricValue = ({ item }) => {
    const value = item.value;
    if (value === null || value === undefined) return <span className='text-fg-muted'>N/A</span>;
    if (item.percent) return <span className='tabular'>{value}%</span>;
    const tone = value < 0 ? 'text-no' : item.signed && value > 0 ? 'text-yes' : 'text-fg';
    return <CoinAmount value={value} signed={item.signed} className={tone} />;
};

const FinancialSection = ({ title, summary, items, showFormulas }) => (
    <section className='space-y-2'>
        <div>
            <h3 className='section-title'>{title}</h3>
            <p className='text-caption text-fg-muted'>{summary}</p>
        </div>
        <ul className='divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface-1'>
            {items.map((item) => (
                <li key={item.name} className='grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-4 py-3'>
                    <div className='min-w-0'>
                        <p className='text-body-sm font-medium text-fg'>{sentenceCase(item.name)}</p>
                        <p className='text-caption text-fg-muted'>{item.description}</p>
                        {showFormulas && <p className='mt-1 font-mono text-caption text-fg-secondary wrap-anywhere'>{item.formula}</p>}
                    </div>
                    <p className='text-body-sm font-semibold'>
                        <MetricValue item={item} />
                    </p>
                </li>
            ))}
        </ul>
    </section>
);

const UserFinancialStatementsLayout = ({ username }) => {
    const [financialData, setFinancialData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showFormulas, setShowFormulas] = useState(false);
    const { isLoggedIn, token } = useAuth();

    useEffect(() => {
        const fetchFinancialData = async () => {
            try {
                const headers = token
                    ? {
                        Authorization: `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                    : {};

                const response = await fetch(`${API_URL}/v0/users/${username}/financial`, { headers });
                if (response.ok) {
                    const data = await response.json();
                    setFinancialData(data.financial);
                } else {
                    throw new Error(`Error fetching financial data: ${response.statusText}`);
                }
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (username && token) {
            fetchFinancialData();
        } else {
            setFinancialData(null);
            setError(null);
            setLoading(false);
        }
    }, [username, token]);

    if (!loading && !error && !financialData) {
        if (!isLoggedIn) return <LoginGate what='financials' />;
    }
    if (loading || error || !financialData) {
        return <PanelState loading={loading} loadingLabel='Loading financials' error={error && `Could not load financials. ${error}`} empty emptyText='No financial data available.' />;
    }

    // Balance Sheet Data
    const balanceSheetItems = [
        {
            name: 'Account Balance',
            value: financialData.accountBalance,
            description: 'Current available funds (cash equivalent)',
            formula: 'Initial Balance + All Gains/Losses'
        },
        {
            name: 'Amount In Play',
            value: financialData.amountInPlay,
            description: 'Total current value of all positions',
            formula: 'Sum of all position values'
        },
        {
            name: 'Amount Borrowed',
            value: financialData.amountBorrowed,
            description: 'Amount owed when account balance is negative',
            formula: 'max(0, -accountBalance)'
        },
        {
            name: 'Retained Earnings',
            value: financialData.retainedEarnings,
            description: 'Funds not currently invested in positions',
            formula: 'accountBalance - amountInPlay'
        },
        {
            name: 'Total Equity',
            value: financialData.equity,
            description: 'Total financial position after liabilities',
            formula: 'retainedEarnings + amountInPlay - amountBorrowed'
        },
        {
            name: 'Maximum Debt Allowed',
            value: financialData.maximumDebtAllowed,
            description: 'Credit limit for borrowing',
            formula: 'System configuration limit'
        }
    ];

    // Income Statement Data
    const incomeStatementItems = [
        {
            name: 'Trading Profits',
            signed: true,
            value: financialData.tradingProfits,
            description: 'Net gains/losses from market positions',
            formula: 'Sum of (position.value - position.totalSpent)'
        },
        {
            name: 'Work Profits',
            signed: true,
            value: financialData.workProfits,
            description: 'Net work profit from resolved stewarded markets',
            formula: 'Resolved participant fees - proposal costs'
        },
        {
            name: 'Unrealized Work Income',
            value: financialData.unrealizedWorkIncome,
            description: 'Projected participant-fee income from unresolved stewarded markets',
            formula: 'Unresolved participant fees'
        },
        {
            name: 'Unrealized Work Profits',
            signed: true,
            value: financialData.unrealizedWorkProfits,
            description: 'Projected work profit from unresolved stewarded markets',
            formula: 'Unresolved participant fees - proposal costs'
        },
        {
            name: 'Total Profits',
            signed: true,
            value: financialData.totalProfits,
            description: 'Combined profits from all sources',
            formula: 'tradingProfits + workProfits'
        },
        {
            name: 'Realized Profits',
            signed: true,
            value: financialData.realizedProfits,
            description: 'Confirmed gains/losses from resolved positions',
            formula: 'Profits from resolved markets only'
        },
        {
            name: 'Potential Profits',
            signed: true,
            value: financialData.potentialProfits,
            description: 'Unrealized gains/losses from active positions',
            formula: 'Profits from unresolved markets only'
        }
    ];

    // Cash Flow Data
    const cashFlowItems = [
        {
            name: 'Total Spent',
            value: financialData.totalSpent,
            description: 'All money invested across all markets',
            formula: 'Sum of all bet amounts ever placed'
        },
        {
            name: 'Total Spent In Play',
            value: financialData.totalSpentInPlay,
            description: 'Money invested in current positions',
            formula: 'Sum of totalSpent for current positions'
        },
        {
            name: 'Amount In Play (Active)',
            value: financialData.amountInPlayActive,
            description: 'Current value of unresolved positions only',
            formula: 'Sum of position values (unresolved markets)'
        }
    ];

    // Market Position Data
    const marketPositionItems = [
        {
            name: 'Realized Value',
            value: financialData.realizedValue,
            description: 'Final value from resolved positions',
            formula: 'Sum of values from resolved markets'
        },
        {
            name: 'Potential Value',
            value: financialData.potentialValue,
            description: 'Current estimated value of active positions',
            formula: 'Sum of values from unresolved markets'
        },
        {
            name: 'Position Efficiency',
            percent: true,
            value: financialData.totalSpentInPlay > 0 ?
                Math.round((financialData.amountInPlayActive / financialData.totalSpentInPlay) * 100) : 0,
            description: 'Current position value vs amount spent (%)',
            formula: '(amountInPlayActive / totalSpentInPlay) × 100'
        }
    ];

    return (
        <div className='space-y-8'>
            <StatGrid
                items={[
                    { label: 'Account balance', value: <MetricValue item={{ value: financialData.accountBalance }} /> },
                    { label: 'Total equity', value: <MetricValue item={{ value: financialData.equity }} /> },
                    { label: 'In play', value: <MetricValue item={{ value: financialData.amountInPlay }} /> },
                    { label: 'Total profits', value: <MetricValue item={{ value: financialData.totalProfits, signed: true }} /> },
                ]}
            />
            <label className='flex w-max cursor-pointer items-center gap-2 text-body-sm text-fg-secondary'>
                <input type='checkbox' checked={showFormulas} onChange={(e) => setShowFormulas(e.target.checked)} className='h-4 w-4 accent-[rgb(var(--fg))]' />
                Show formulas
            </label>
            <div className='grid gap-8 lg:grid-cols-2'>
                <FinancialSection title='Balance sheet' summary='Financial position' items={balanceSheetItems} showFormulas={showFormulas} />
                <FinancialSection title='Income statement' summary='Profitability' items={incomeStatementItems} showFormulas={showFormulas} />
                <FinancialSection title='Cash flow' summary='Investment activity' items={cashFlowItems} showFormulas={showFormulas} />
                <FinancialSection title='Market positions' summary='Trading performance' items={marketPositionItems} showFormulas={showFormulas} />
            </div>
        </div>
    );
};

export default UserFinancialStatementsLayout;
