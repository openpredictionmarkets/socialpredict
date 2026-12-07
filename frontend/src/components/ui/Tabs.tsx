import React, { useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

export interface TabItem {
  id: string;
  label: ReactNode;
  badge?: ReactNode;
  content: ReactNode;
}

interface TabsProps {
  tabs: TabItem[];
  value: string | undefined;
  onChange: (id: string) => void;
  label: string;
  className?: string;
  panelClassName?: string;
  fill?: boolean;
  size?: 'sm' | 'md';
  variant?: 'line' | 'pills';
}

/**
 * APG tabs: roving tabindex, Left/Right with wrap, Home/End.
 * tabs: [{ id, label, badge?, content }]
 */
const Tabs = ({ tabs, value, onChange, label, className = '', panelClassName = 'pt-4', fill = false, size = 'md', variant = 'line' }: TabsProps) => {
  const pills = variant === 'pills';
  const baseId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === value));

  const focusTab = (index: number) => {
    const next = (index + tabs.length) % tabs.length;
    onChange(tabs[next].id);
    listRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowRight: activeIndex + 1, ArrowLeft: activeIndex - 1, Home: 0, End: tabs.length - 1 };
    if (event.key in keys) {
      event.preventDefault();
      focusTab(keys[event.key]);
    }
  };

  const active = tabs[activeIndex];
  const height = size === 'sm' ? 'h-10' : 'h-11';

  return (
    <div className={className}>
      <div
        ref={listRef}
        role='tablist'
        aria-label={label}
        onKeyDown={onKeyDown}
        className={`flex gap-1 overflow-x-auto [scrollbar-width:none] ${pills ? `${fill ? 'w-full' : 'w-fit max-w-full'} rounded-full bg-surface-2 p-1` : 'border-b border-border-subtle'}`}
      >
        {tabs.map((tab, index) => {
          const selected = index === activeIndex;
          return (
            <button
              key={tab.id}
              type='button'
              role='tab'
              id={`${baseId}-tab-${index}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${index}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => onChange(tab.id)}
              className={
                pills
                  ? `h-8 shrink-0 whitespace-nowrap rounded-full px-3.5 text-body-sm font-semibold transition-colors duration-fast ${fill ? 'flex-1' : ''}
                    ${selected ? 'bg-surface-1 text-fg shadow-sm' : 'text-fg-muted hover:text-fg'}`
                  : `relative ${height} ${fill ? 'flex-1' : ''} shrink-0 whitespace-nowrap px-3 ${size === 'sm' ? 'text-body-sm' : 'text-[0.9375rem]'} font-semibold transition-colors duration-fast
                ${selected ? 'text-fg' : 'text-fg-muted hover:text-fg'}
                after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:rounded-full after:transition-colors
                ${selected ? 'after:bg-fg' : 'after:bg-transparent'} focus-visible:outline-offset-[-2px]`
              }
            >
              <span className='inline-flex items-center gap-2'>
                {tab.label}
                {tab.badge ? (
                  <span className='chip chip-neutral tabular' aria-label={`${tab.badge} items`}>
                    {tab.badge}
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {active && (
        <div
          role='tabpanel'
          id={`${baseId}-panel-${activeIndex}`}
          aria-labelledby={`${baseId}-tab-${activeIndex}`}
          tabIndex={0}
          className={`${panelClassName} focus-visible:outline-offset-4`}
        >
          {active.content}
        </div>
      )}
    </div>
  );
};

export default Tabs;
