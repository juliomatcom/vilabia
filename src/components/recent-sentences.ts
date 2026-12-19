'use client';

import { useSyncExternalStore } from 'react';
import { remember } from '@/lib/application/games/frases/deal';

export const RECENT_SENTENCES_KEY = 'vilabia.frases.vistas';

const EMPTY: readonly string[] = [];
let snapshot: readonly string[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

const load = (): void => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const raw = localStorage.getItem(RECENT_SENTENCES_KEY);
    if (raw === null) return;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.every((item): item is string => typeof item === 'string')) {
      snapshot = parsed;
    }
  } catch {
    snapshot = EMPTY;
  }
};

const getSnapshot = (): readonly string[] => {
  load();
  return snapshot;
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  load();
  return () => {
    listeners.delete(listener);
  };
};

export const rememberSentence = (sentence: string): void => {
  load();
  const next = remember(snapshot, sentence);
  if (next.length === snapshot.length && next.every((item, index) => item === snapshot[index])) {
    return;
  }
  snapshot = next;
  try {
    localStorage.setItem(RECENT_SENTENCES_KEY, JSON.stringify(next));
  } catch {
    // storage blocked: the remembered sequence lasts for this visit only
  }
  listeners.forEach((listener) => listener());
};

export const forgetRecentSentences = (): void => {
  snapshot = EMPTY;
  loaded = false;
  try {
    localStorage.removeItem(RECENT_SENTENCES_KEY);
  } catch {
    // storage blocked: there is nothing to remove
  }
  listeners.forEach((listener) => listener());
};

export const useRecentSentences = (): readonly string[] =>
  useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);

export const recentSentences = (): readonly string[] => {
  load();
  return snapshot;
};
