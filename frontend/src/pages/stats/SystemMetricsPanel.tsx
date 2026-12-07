import LoadingSpinner from '../../components/loaders/LoadingSpinner';
import { ComputePrompt, MetricCard, MetricGroup, ReportingNotice, SectionHeader } from './StatsKit';
import type { SystemMetrics } from '../../api/types';

interface SystemMetricsPanelProps {
  systemMetrics: SystemMetrics | null;
  metricsLoading: boolean;
  metricsError: string | null;
  metricsLoginRequired: boolean;
  metricsFreshnessLabel: string;
  showFormulas: Record<string, boolean>;
  toggleFormula: (key: string) => void;
  fetchSystemMetrics: () => void;
}

export const SystemMetricsPanel = ({
  systemMetrics,
  metricsLoading,
  metricsError,
  metricsLoginRequired,
  metricsFreshnessLabel,
  showFormulas,
  toggleFormula,
  fetchSystemMetrics,
}: SystemMetricsPanelProps) => {
  const m = systemMetrics;
  // Read only inside the `m &&` block below, where it is set.
  const surplus = m?.verification.surplus.value;
  return (
    <div className='space-y-6'>
      <SectionHeader
        title='System financial metrics'
        beta
        action={
          <button type='button' onClick={fetchSystemMetrics} disabled={metricsLoading} className='btn btn-primary shrink-0'>
            {metricsLoading ? 'Calculating…' : systemMetrics ? 'Recalculate' : 'Calculate metrics'}
          </button>
        }
      >
        Balance calculations may not line up perfectly yet while the accounting logic is refined.
      </SectionHeader>

      {metricsLoading && <LoadingSpinner label='Computing system metrics' />}
      {metricsError && <ReportingNotice message={metricsError} loginRequired={metricsLoginRequired} errorLabel='Could not load metrics' />}
      {!systemMetrics && !metricsLoading && !metricsError && (
        <ComputePrompt>Analyses every user, market and transaction. Choose Calculate metrics to run it.</ComputePrompt>
      )}

      {m && !metricsLoading && (
        <div className='space-y-8'>
          <MetricGroup title='Money created' subtitle='Total system capacity'>
            <MetricCard title='User debt capacity' value={m.moneyCreated.userDebtCapacity.value} formula={m.moneyCreated.userDebtCapacity.formula} explanation={m.moneyCreated.userDebtCapacity.explanation} onToggleFormula={() => toggleFormula('userDebtCapacity')} showFormula={showFormulas.userDebtCapacity} />
            <MetricCard title='Number of users' value={m.moneyCreated.numUsers.value} explanation={m.moneyCreated.numUsers.explanation} coins={false} />
          </MetricGroup>
          <MetricGroup title='Money utilized' subtitle='Where the money went'>
            <MetricCard title='Unused debt capacity' value={m.moneyUtilized.unusedDebt.value} formula={m.moneyUtilized.unusedDebt.formula} explanation={m.moneyUtilized.unusedDebt.explanation} onToggleFormula={() => toggleFormula('unusedDebt')} showFormula={showFormulas.unusedDebt} />
            <MetricCard title='Active bet volume' value={m.moneyUtilized.activeBetVolume.value} formula={m.moneyUtilized.activeBetVolume.formula} explanation={m.moneyUtilized.activeBetVolume.explanation} onToggleFormula={() => toggleFormula('activeBetVolume')} showFormula={showFormulas.activeBetVolume} />
            <MetricCard title='Market creation fees' value={m.moneyUtilized.marketCreationFees.value} formula={m.moneyUtilized.marketCreationFees.formula} explanation={m.moneyUtilized.marketCreationFees.explanation} onToggleFormula={() => toggleFormula('marketCreationFees')} showFormula={showFormulas.marketCreationFees} />
            <MetricCard title='Participation fees' value={m.moneyUtilized.participationFees.value} formula={m.moneyUtilized.participationFees.formula} explanation={m.moneyUtilized.participationFees.explanation} onToggleFormula={() => toggleFormula('participationFees')} showFormula={showFormulas.participationFees} />
            <MetricCard title='Bonuses paid' value={m.moneyUtilized.bonusesPaid.value} explanation={m.moneyUtilized.bonusesPaid.explanation} />
            <MetricCard title='Total utilized' value={m.moneyUtilized.totalUtilized.value} formula={m.moneyUtilized.totalUtilized.formula} explanation={m.moneyUtilized.totalUtilized.explanation} onToggleFormula={() => toggleFormula('totalUtilized')} showFormula={showFormulas.totalUtilized} isTotal />
          </MetricGroup>
          <MetricGroup title='Accounting check' subtitle='Does everything balance?'>
            <MetricCard title='System balanced' value={m.verification.balanced.value === true ? 'Yes' : 'No'} explanation={m.verification.balanced.explanation} colorClass={m.verification.balanced.value === true ? 'text-yes' : 'text-no'} isStatus />
            <MetricCard title='Surplus or deficit' value={surplus} formula={m.verification.surplus.formula} explanation={m.verification.surplus.explanation} onToggleFormula={() => toggleFormula('surplus')} showFormula={showFormulas.surplus} colorClass={surplus === 0 ? 'text-yes' : surplus! > 0 ? 'text-warning' : 'text-no'} />
          </MetricGroup>
          {metricsFreshnessLabel && <p className='text-caption text-fg-muted'>Generated at {metricsFreshnessLabel}. Trade confirmations are authoritative.</p>}
        </div>
      )}
    </div>
  );
};
