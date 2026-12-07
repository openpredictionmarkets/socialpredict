import { Field, ToggleCard, textInputClass } from './EditorKit';
import type { ReactNode } from 'react';
import type { ModeKey, PageState } from './layoutModel';

interface LayoutSettingsPanelProps {
  title: string;
  purpose: string;
  route: string;
  selectedMode: ModeKey;
  state: PageState;
  blocks: string[];
  saving: boolean;
  editable: boolean;
  topicPicker: ReactNode;
  onChange: (updates: Partial<PageState>) => void;
  onSave: () => void;
}

export const LayoutSettingsPanel = ({ title, purpose, route, selectedMode, state, blocks, saving, editable, topicPicker, onChange, onSave }: LayoutSettingsPanelProps) => (
    <div className="panel panel-pad min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h4 className="text-title-sm font-semibold text-fg">{title}</h4>
          <p className="mt-1 max-w-2xl text-body-sm text-fg-secondary">{purpose}</p>
          <p className="mt-1 font-mono text-caption text-fg-muted wrap-anywhere">{route}</p>
        </div>
        <button
          type="button"
          disabled={saving || !editable}
          onClick={onSave}
          className="btn btn-primary"
        >
          {saving ? 'Saving…' : 'Save layout'}
        </button>
      </div>

      {topicPicker}

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Field label="Page title" className="md:col-span-2">
          <input
            value={state.title}
            maxLength={160}
            onChange={(event) => onChange({ title: event.target.value })}
            className={textInputClass}
          />
        </Field>
        <Field label="Page description" className="md:col-span-2">
          <textarea
            value={state.description}
            maxLength={500}
            rows={3}
            onChange={(event) => onChange({ description: event.target.value })}
            className={textInputClass}
          />
        </Field>
        <Field label="Empty CMS recommendation limit">
          <input
            type="number"
            min="1"
            max="50"
            value={state.defaultRecommendationLimit}
            onChange={(event) => onChange({ defaultRecommendationLimit: Number(event.target.value || 1) })}
            className={textInputClass}
          />
        </Field>
        <Field label="Curated CMS recommendation limit">
          <input
            type="number"
            min="1"
            max="50"
            value={state.curatedRecommendationLimit}
            onChange={(event) => onChange({ curatedRecommendationLimit: Number(event.target.value || 1) })}
            className={textInputClass}
          />
        </Field>
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {selectedMode === 'top' && (
          <ToggleCard
            title="Topic pins"
            description="Create the persistent topic navigation bar. TOP Topic Pins appear on /markets and every secondary topic page."
            checked={state.featuredTopicsEnabled}
            onChange={(checked) => onChange({ featuredTopicsEnabled: checked })}
          />
        )}
        <ToggleCard
          title="Market pins"
          description={selectedMode === 'secondary' ? 'Pin active markets for this topic page only.' : 'Pin active markets as large chart cards before long fallback lists.'}
          checked={selectedMode === 'secondary' ? true : state.featuredMarketsEnabled}
          onChange={(checked) => onChange({ featuredMarketsEnabled: checked })}
        />
      </div>

      <div className="mt-6 rounded-xl border border-border-subtle bg-surface-2 p-4">
        <h5 className="text-body-sm font-semibold text-fg">Selected render blocks</h5>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-body-sm text-fg-secondary">
          {blocks.map((block) => (
            <li key={block}>{block}</li>
          ))}
        </ol>
      </div>
    </div>
);
