import { Field, Pill, textInputClass } from './EditorKit';
import { MarketPinSearch } from './MarketPinSearch';
import type { EditorPin, IndexedPin } from './layoutModel';

interface MarketPinsPanelProps {
  pins: IndexedPin[];
  saving: boolean;
  onAdd: () => void;
  onSave: () => void;
  onUpdate: (index: number, updates: Partial<EditorPin>) => void;
  onRemove: (index: number) => void;
  editable: boolean;
  isTopicPage: boolean;
  topicSlug: string;
}

export const MarketPinsPanel = ({ pins, saving, onAdd, onSave, onUpdate, onRemove, editable, isTopicPage, topicSlug }: MarketPinsPanelProps) => (
    <div className="panel panel-pad min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-title-sm font-semibold text-fg">Market pins</h4>
          <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
            {isTopicPage
              ? `Market pins render selected active ${topicSlug || 'topic'} markets on this topic page only.`
              : 'Market pins render selected active markets as featured chart cards. Search active markets, select one, then save.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onAdd} disabled={!editable} className="btn btn-sm btn-secondary">Add market pin</button>
          <button type="button" disabled={saving || !editable} onClick={onSave} className="btn btn-sm btn-primary">
            {saving ? 'Saving…' : 'Save pins'}
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Pill>{pins.length} market pins</Pill>
      </div>
      <div className="mt-4 space-y-3">
        {pins.length === 0 && <p className="rounded-md border border-dashed border-border-strong p-4 text-body-sm text-fg-muted">No market pins yet.</p>}
        {pins.map(({ pin, index }) => (
          <div key={`market-${pin.id || pin.marketId || index}`} className="grid gap-3 rounded-xl border border-border-subtle bg-surface-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,90px)]">
            <MarketPinSearch pin={pin} tagSlug={isTopicPage ? topicSlug : ''} onSelect={(marketId) => onUpdate(index, { marketId: Number(marketId), label: '' })} />
            <Field label="Order">
              <input type="number" value={pin.sortOrder || index + 1} onChange={(event) => onUpdate(index, { sortOrder: Number(event.target.value || 0) })} className={textInputClass} />
            </Field>
            <div className="md:col-span-2">
              <button type="button" onClick={() => onRemove(index)} className="btn btn-sm btn-danger">
                Remove market pin
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
);
