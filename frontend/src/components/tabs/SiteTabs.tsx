import React, { createContext, useContext, useEffect, useState } from 'react';
import Tabs from '../ui/Tabs';
import type { ReactNode } from 'react';

export interface SiteTab {
  label: string;
  content: ReactNode;
  badge?: ReactNode;
  onSelect?: () => void;
}

interface SiteTabsProps {
  tabs: SiteTab[];
  onTabChange?: (label: string) => void;
  defaultTab?: string;
  activeTab?: string;
  label?: string;
}

// Nested tab sets render as pills so the hierarchy stays readable.
const DepthContext = createContext(0);

// Label-keyed wrapper over the shared Tabs component, kept for the many existing callers.
const SiteTabs = ({ tabs, onTabChange, defaultTab, activeTab, label }: SiteTabsProps) => {
  const depth = useContext(DepthContext);
  const [internalActiveTab, setInternalActiveTab] = useState(defaultTab || tabs[0]?.label);
  const currentTab = activeTab ?? internalActiveTab;

  useEffect(() => {
    if (defaultTab) setInternalActiveTab(defaultTab);
  }, [defaultTab]);

  const handleChange = (tabLabel: string) => {
    if (onTabChange) onTabChange(tabLabel);
    else setInternalActiveTab(tabLabel);
    tabs.find((t) => t.label === tabLabel)?.onSelect?.();
  };

  return (
    <DepthContext.Provider value={depth + 1}>
      <Tabs
        label={label || (depth ? 'Sections' : 'Page sections')}
        variant={depth ? 'pills' : 'line'}
        value={currentTab}
        onChange={handleChange}
        panelClassName={depth ? 'pt-3' : 'pt-5'}
        tabs={tabs.map((t) => ({ id: t.label, label: t.label, badge: t.badge, content: t.content }))}
      />
    </DepthContext.Provider>
  );
};

export default SiteTabs;
