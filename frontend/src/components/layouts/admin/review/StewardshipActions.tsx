import { reviewRowKey } from './reviewUtils';
import type { LifecycleRow } from '../../profile/MarketLifecycleTable';
import type { AdminUser } from '../../../../api/types';

export interface StewardForm {
  stewardUsername?: string;
  reason?: string;
}

interface StewardshipActionsProps {
  market: LifecycleRow;
  form: StewardForm;
  moderators: AdminUser[];
  busy: boolean;
  onChange: (updates: StewardForm) => void;
  onSubmit: () => void;
}

export const StewardshipActions = ({ market, form, moderators, busy, onChange, onSubmit }: StewardshipActionsProps) => {
  const key = reviewRowKey(market);
  const currentSteward = market.stewardUsername || market.creatorUsername || '';
  const selectedSteward = String(form.stewardUsername || '').trim();
  const reason = String(form.reason || '').trim();
  const canSubmit = selectedSteward && reason && selectedSteward !== currentSteward;
  const stewardListId = `steward-options-${key}`;

  return (
    <div className="grid min-w-0 gap-3">
      <label className="grid gap-1.5">
        <span className="text-body-sm font-medium text-fg">New steward</span>
        <input
          list={stewardListId}
          value={form.stewardUsername}
          onChange={(event) => onChange({ stewardUsername: event.target.value })}
          placeholder="Search active moderators by username"
          className="input"
        />
        <datalist id={stewardListId}>
          {moderators.map((moderator) => (
            <option
              key={moderator.username}
              value={moderator.username}
              label={moderator.displayName || moderator.username}
            />
          ))}
        </datalist>
      </label>
      <textarea
        value={form.reason}
        onChange={(event) => onChange({ reason: event.target.value })}
        rows={3}
        placeholder="Reason for stewardship reassignment"
        className="input"
      />
      <button
        type="button"
        disabled={busy || !canSubmit}
        onClick={onSubmit}
        className="btn btn-secondary"
      >
        Reassign steward
      </button>
      {selectedSteward === currentSteward && (
        <p className="text-caption text-fg-muted">Choose a different active moderator to enable reassignment.</p>
      )}
    </div>
  );
};
