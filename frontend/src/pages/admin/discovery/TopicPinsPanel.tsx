import { Field, Pill, textInputClass } from './EditorKit';
import { tagOptionLabel, tagOptionsWithCurrent } from './layoutModel';
import type { EditorPin, IndexedPin, TagOption } from './layoutModel';

interface TopicPinsPanelProps {
  pins: IndexedPin[];
  saving: boolean;
  onAdd: () => void;
  onSave: () => void;
  onUpdate: (index: number, updates: Partial<EditorPin>) => void;
  onRemove: (index: number) => void;
  tagOptions: TagOption[];
}

export const TopicPinsPanel = ({ pins, saving, onAdd, onSave, onUpdate, onRemove, tagOptions }: TopicPinsPanelProps) => (
    <div className="panel panel-pad min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-title-sm font-semibold text-fg">Topic pins</h4>
          <p className="mt-1 max-w-prose text-body-sm text-fg-secondary">
            Topic pins build the persistent market topic nav bar. Each entry points to an active tag and appears on /markets and every /markets/topic/:slug page.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onAdd}
            disabled={tagOptions.length === 0}
            className="btn btn-sm btn-secondary"
            title={tagOptions.length === 0 ? 'Create an active tag before adding topic pins.' : 'Add a pinned topic from active tags.'}
          >
            Add topic pin
          </button>
          <button type="button" disabled={saving} onClick={onSave} className="btn btn-sm btn-primary">
            {saving ? 'Saving…' : 'Save pins'}
          </button>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Pill>{pins.length} topic pins</Pill>
      </div>
      <div className="mt-4 space-y-3">
        {pins.length === 0 && <p className="rounded-md border border-dashed border-border-strong p-4 text-body-sm text-fg-muted">No topic pins yet.</p>}
        {pins.map(({ pin, index }) => (
          <div key={`topic-${pin.id || pin.targetPageSlug || index}`} className="grid gap-3 rounded-xl border border-border-subtle bg-surface-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,90px)]">
            <Field label="Nav label">
              <input value={pin.label || ''} onChange={(event) => onUpdate(index, { label: event.target.value })} className={textInputClass} />
            </Field>
            <Field label="Target topic tag">
              <select
                value={pin.targetPageSlug || ''}
                onChange={(event) => onUpdate(index, { targetPageSlug: event.target.value })}
                className={textInputClass}
              >
                {tagOptions.length === 0 && !pin.targetPageSlug && (
                  <option value="">Create an active tag first</option>
                )}
                {tagOptionsWithCurrent(tagOptions, pin.targetPageSlug).map((tag) => (
                  <option key={tag.slug} value={tag.slug}>
                    {tagOptionLabel(tag)}{tag.isActive === false ? ' - inactive or missing' : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Order">
              <input type="number" value={pin.sortOrder || index + 1} onChange={(event) => onUpdate(index, { sortOrder: Number(event.target.value || 0) })} className={textInputClass} />
            </Field>
            <div className="md:col-span-3">
              <button type="button" onClick={() => onRemove(index)} className="btn btn-sm btn-danger">
                Remove topic pin
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
);
