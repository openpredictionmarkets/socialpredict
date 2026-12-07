import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

export type ThemePreference = 'dark' | 'light' | 'system';
export type Theme = 'dark' | 'light';

interface ThemeContextValue {
  preference: ThemePreference;
  theme: Theme;
  setPreference: (next: ThemePreference) => void;
}

const STORAGE_KEY = 'sp-theme';
const PREFERENCES: ThemePreference[] = ['dark', 'light', 'system'];

const readPreference = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return PREFERENCES.includes(stored as ThemePreference) ? (stored as ThemePreference) : 'dark';
  } catch {
    return 'dark';
  }
};

const systemTheme = (): Theme =>
  window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';

const applyTheme = (theme: Theme) => {
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
};

const ThemeContext = createContext<ThemeContextValue>({ preference: 'dark', theme: 'dark', setPreference: () => {} });

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [preference, setPreferenceState] = useState<ThemePreference>(readPreference);
  const [system, setSystem] = useState(systemTheme);
  const theme = preference === 'system' ? system : preference;
  const preferenceRef = useRef(preference);

  // Themes are applied before the state update so children that read tokens while rendering see the new values.
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const query = window.matchMedia('(prefers-color-scheme: light)');
    const onChange = () => {
      const next = query.matches ? 'light' : 'dark';
      if (preferenceRef.current === 'system') applyTheme(next);
      setSystem(next);
    };
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const setPreference = useCallback((next: ThemePreference) => {
    if (!PREFERENCES.includes(next)) return;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the choice still applies for this visit.
    }
    preferenceRef.current = next;
    applyTheme(next === 'system' ? systemTheme() : next);
    setPreferenceState(next);
  }, []);

  const value = useMemo(() => ({ preference, theme, setPreference }), [preference, theme, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);

// Reads a token as a CSS color string for libraries that cannot use CSS variables directly.
export const tokenColor = (name: string, alpha = 1) => {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim();
  return raw ? `rgb(${raw} / ${alpha})` : undefined;
};
