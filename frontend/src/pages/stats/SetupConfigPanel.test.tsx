/** @vitest-environment jsdom */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SetupConfigPanel } from './SetupConfigPanel';
import type { SetupConfiguration } from '../../api/types';

afterEach(cleanup);

const sampleSetupConfiguration: SetupConfiguration = {
  initialMarketProbability: 0.5,
  initialMarketSubsidization: 10,
  initialMarketYes: 0,
  initialMarketNo: 0,
  createMarketCost: 10,
  traderBonus: 1,
  groupAddAnswerCost: 2,
  groupSoftAnswerThreshold: 12,
  groupHardAnswerSafetyCap: 50,
  initialAccountBalance: 0,
  maximumDebtAllowed: 1500,
  minimumBet: 1,
  maxDustPerSale: 1,
  initialBetFee: 1,
  buySharesFee: 0,
  sellSharesFee: 0,
};

describe('SetupConfigPanel', () => {
  it('renders backend-provided setup explanations alongside formatted configuration values', () => {
    render(
      <SetupConfigPanel
        setupConfiguration={sampleSetupConfiguration}
        setupExplanations={{
          maximumDebtAllowed: 'Backend explanation for maximum allowed debt',
          groupAddAnswerCost: 'Fee charged when adding a new answer option to a multiple-choice market group',
        }}
      />
    );

    expect(screen.getByText('maximumDebtAllowed')).not.toBeNull();
    expect(screen.getByText('Backend explanation for maximum allowed debt')).not.toBeNull();
    expect(screen.getByText((1500).toLocaleString())).not.toBeNull();

    expect(screen.getByText('groupAddAnswerCost')).not.toBeNull();
    expect(screen.getByText('Fee charged when adding a new answer option to a multiple-choice market group')).not.toBeNull();
  });

  it('falls back to the generic description when an explanation is missing or blank', () => {
    render(
      <SetupConfigPanel
        setupConfiguration={sampleSetupConfiguration}
        setupExplanations={{
          initialMarketProbability: '   ',
        }}
      />
    );

    const fallbacks = screen.getAllByText('Configuration parameter for platform behavior');
    expect(fallbacks.length).toBe(Object.keys(sampleSetupConfiguration).length);
  });
});
