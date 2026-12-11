'use client';

import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark';

export const THEME_KEY = 'vilabia-theme';

export const THEME_INIT_SCRIPT = `try{if(localStorage.getItem('${THEME_KEY}')==='dark')document.documentElement.dataset.theme='dark'}catch(e){}`;

const listeners = new Set<() => void>();

const getTheme = (): Theme =>
  document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const setTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage blocked (private mode): the choice lasts for this visit only
  }
  listeners.forEach((listener) => listener());
};

export const useTheme = (): readonly [Theme, () => void] => {
  const theme = useSyncExternalStore(subscribe, getTheme, (): Theme => 'light');
  return [theme, () => setTheme(theme === 'dark' ? 'light' : 'dark')];
};
