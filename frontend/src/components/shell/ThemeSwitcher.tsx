import React from 'react';
import Icon from '../ui/Icon';
import Segmented from '../ui/Segmented';
import { useTheme } from '../ui/ThemeProvider';
import type { SegmentedOption } from '../ui/Segmented';
import type { ThemePreference } from '../ui/ThemeProvider';

const OPTIONS: SegmentedOption<ThemePreference>[] = [
  { value: 'dark', label: 'Dark', icon: <Icon name='moon' size={16} /> },
  { value: 'light', label: 'Light', icon: <Icon name='sun' size={16} /> },
  { value: 'system', label: 'Auto', icon: <Icon name='monitor' size={16} /> },
];

export const ThemeSwitcher = ({ compact = false, className = '' }: { compact?: boolean; className?: string }) => {
  const { preference, setPreference } = useTheme();
  const options = compact ? OPTIONS.map((o) => ({ ...o, label: <span className='sr-only'>{o.label}</span> })) : OPTIONS;
  return (
    <Segmented
      legend='Theme'
      options={options}
      value={preference}
      onChange={setPreference}
      size='sm'
      fill={!compact}
      className={className}
    />
  );
};

export default ThemeSwitcher;
