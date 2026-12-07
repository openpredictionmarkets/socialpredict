import MarketTagChips from '../../../markets/MarketTagChips';
import type { AdminMarketTag } from '../../../../api/types';

interface MarketTagRowProps {
  tag: AdminMarketTag;
  busy: boolean;
  onToggleActive: () => void;
}

export const MarketTagRow = ({ tag, busy, onToggleActive }: MarketTagRowProps) => (
  <div className="panel panel-pad grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[minmax(0,1fr),auto] md:items-center">
    <div className="min-w-0">
      <MarketTagChips tags={[tag]} />
      <div className="mt-1 font-mono text-caption text-fg-muted wrap-anywhere">{tag.slug}</div>
      {tag.description && <p className="mt-1 text-body-sm text-fg-secondary wrap-anywhere">{tag.description}</p>}
      {!tag.isActive && <p className="mt-2 text-caption text-warning">Inactive tags stay visible on historical markets and layouts but cannot be newly assigned.</p>}
    </div>
    <button
      type="button"
      disabled={busy}
      onClick={onToggleActive}
      className={`btn btn-sm justify-self-start ${tag.isActive ? 'btn-danger' : 'btn-secondary'}`}
    >
      {tag.isActive ? 'Deactivate' : 'Reactivate'}
    </button>
  </div>
);
