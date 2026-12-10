'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const ThemeContext = createContext(null);
const STORAGE_KEY = 'mystore-theme';
const VALID_THEMES = ['light', 'dark', 'system'];

function getSystemTheme() {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  const resolved = theme === 'system' ? getSystemTheme() : theme;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  document.documentElement.style.colorScheme = resolved;
  return resolved;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
}

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState('light');
  const [resolvedTheme, setResolvedTheme] = useState('light');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    let saved = 'light';
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (VALID_THEMES.includes(stored)) saved = stored;
    } catch {
      // Storage may be disabled; the theme still works for this session.
    }

    setThemeState(saved);
    setResolvedTheme(applyTheme(saved));
    setMounted(true);

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (saved === 'system') setResolvedTheme(applyTheme('system'));
    };
    media.addEventListener?.('change', handleSystemChange);

    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      const next = VALID_THEMES.includes(event.newValue) ? event.newValue : 'light';
      saved = next;
      setThemeState(next);
      setResolvedTheme(applyTheme(next));
    };
    window.addEventListener('storage', handleStorage);

    return () => {
      media.removeEventListener?.('change', handleSystemChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const setTheme = useCallback((nextTheme) => {
    if (!VALID_THEMES.includes(nextTheme)) return;
    setThemeState(nextTheme);
    setResolvedTheme(applyTheme(nextTheme));
    try {
      window.localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // Ignore unavailable storage.
    }
  }, []);

  const value = useMemo(() => ({
    theme,
    resolvedTheme,
    setTheme,
    mounted,
  }), [theme, resolvedTheme, setTheme, mounted]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
