import { Pill } from './EditorKit';
import { layoutModes, persistedTables } from './layoutModel';
import type { LayoutMode, ModeKey } from './layoutModel';

export const LayoutTypeSidebar = ({ selectedMode, onSelect }: { selectedMode: ModeKey; onSelect: (mode: ModeKey) => void }) => (
  <div className="min-w-0 space-y-4">
    <div className="panel p-4">
      <h4 className="text-body-sm font-semibold text-fg">Layout type</h4>
      <div className="mt-3 grid gap-2">
        {// Object.entries widens the keys to string; they are the layoutModes keys.
        (Object.entries(layoutModes) as Array<[ModeKey, LayoutMode]>).map(([key, item]) => (
          <button
            key={key}
            type="button"
            onClick={() => onSelect(key)}
            aria-pressed={selectedMode === key}
            className={`rounded-md border px-3 py-2.5 text-left text-body-sm transition-colors duration-fast ${
              selectedMode === key
                ? 'border-fg bg-surface-2 text-fg'
                : 'border-border-subtle text-fg-secondary hover:border-border-strong hover:text-fg'
            }`}
          >
            <span className="block font-semibold">{item.label}</span>
            <span className="mt-0.5 block font-mono text-caption text-fg-muted">{item.route}</span>
          </button>
        ))}
      </div>
    </div>

    <div className="panel p-4">
      <h4 className="text-body-sm font-semibold text-fg">Persisted backend tables</h4>
      <div className="mt-3 flex flex-wrap gap-2">
        {persistedTables.map((table) => (
          <Pill key={table}>{table}</Pill>
        ))}
      </div>
    </div>
  </div>
);
