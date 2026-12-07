import type { ApiError, SellResponse, UserPosition } from '../../../api/types';

export type Side = 'YES' | 'NO';
export type QuoteError = Pick<ApiError, 'message' | 'details'> | string | null;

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

export interface Shares {
    noSharesOwned: number;
    yesSharesOwned: number;
    value: number;
    noSellableShares?: number;
    yesSellableShares?: number;
    noSellableValue: number;
    yesSellableValue: number;
}

export const normalizeShares = (data: ShareSource | ShareSource[] | null | undefined): Shares => {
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

export const defaultSaleAmount = () => {
    return 1;
};

export const buildSaleSuccessMessage = (data: SellResponse) => {
    const dust = Number(data?.dust) || 0;
    const netProceeds = Number(data?.netProceeds ?? data?.saleValue) || 0;
    const base = `Sale successful! Sold ${data.sharesSold} shares and credited ${netProceeds} credits.`;
    if (dust <= 0) {
        return base;
    }
    return `${base} Dust assessed: ${dust} credit${dust === 1 ? '' : 's'} retained by the market due to whole-share rounding.`;
};
