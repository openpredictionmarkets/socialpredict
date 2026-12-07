export interface EditorTab {
  key: string;
  label: string;
}

export const EditorViewTabs = ({ tabs, active, onChange }: { tabs: EditorTab[]; active: string; onChange: (key: string) => void }) => (
  <div className="flex flex-wrap gap-1 rounded-md bg-surface-2 p-0.5" role="group" aria-label="Editor views">
    {tabs.map((tab) => (
      <button
        key={tab.key}
        type="button"
        onClick={() => onChange(tab.key)}
        aria-pressed={active === tab.key}
        className={`min-h-9 rounded-[5px] px-3 py-1.5 text-left text-body-sm font-medium transition-colors duration-fast ${
          active === tab.key
            ? 'bg-surface-1 text-fg shadow-[0_0_0_1px_rgb(var(--border-subtle))]'
            : 'text-fg-muted hover:text-fg'
        }`}
      >
        {tab.label}
      </button>
    ))}
  </div>
);
