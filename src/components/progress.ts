'use client';

import { useSyncExternalStore } from 'react';
import {
  EMPTY_PROGRESS,
  advanceAdivina,
  advancePalabra,
  advanceTema,
  completeSilaba,
  openSilaba,
  parseProgressJson,
  setDificultad,
  setVelocidad,
  type ProgressData,
  type ProgressGameSlug,
  type TematicSlug,
} from '@/lib/application/progress';

export const PROGRESS_KEY = 'vilabia.progreso';

let snapshot: ProgressData = EMPTY_PROGRESS;
let loaded = false;
let storageListening = false;
const listeners = new Set<() => void>();

const read = (): ProgressData => {
  try {
    return parseProgressJson(window.localStorage.getItem(PROGRESS_KEY));
  } catch {
    return EMPTY_PROGRESS;
  }
};

const load = (): void => {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  snapshot = read();
};

const notify = (): void => {
  listeners.forEach((listener) => listener());
};

const onStorage = (event: StorageEvent): void => {
  if (event.key !== PROGRESS_KEY && event.key !== null) return;
  snapshot = event.newValue === null ? EMPTY_PROGRESS : parseProgressJson(event.newValue);
  loaded = true;
  notify();
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  load();
  if (typeof window !== 'undefined' && !storageListening) {
    window.addEventListener('storage', onStorage);
    storageListening = true;
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && storageListening && typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
      storageListening = false;
    }
  };
};

const getSnapshot = (): ProgressData => {
  load();
  return snapshot;
};

const getServerSnapshot = (): ProgressData => EMPTY_PROGRESS;

const update = (change: (current: ProgressData) => ProgressData): void => {
  load();
  const next = change(snapshot);
  if (next === snapshot) return;
  snapshot = next;
  try {
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {
    // storage blocked: this visit keeps its progress
  }
  notify();
};

export const recordAdivina = (level: number, correct: boolean): void => {
  update((current) => advanceAdivina(current, level, correct));
};

export const recordPalabra = (topic: string, level: number): void => {
  update((current) => advancePalabra(current, topic, level));
};

export const recordSilabaOpened = (key: string): void => {
  update((current) => openSilaba(current, key));
};

export const recordSilabaCompleted = (key: string): void => {
  update((current) => completeSilaba(current, key));
};

export const recordTema = (
  game: TematicSlug,
  theme: string,
  level: number,
  correct: boolean,
): void => {
  update((current) => advanceTema(current, game, theme, level, correct));
};

export const recordVelocidad = (game: ProgressGameSlug, value: number): void => {
  update((current) => setVelocidad(current, game, value));
};

export const recordDificultad = (game: ProgressGameSlug, value: number): void => {
  update((current) => setDificultad(current, game, value));
};

export const resetProgress = (): void => {
  snapshot = EMPTY_PROGRESS;
  loaded = false;
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
  } catch {
    // storage blocked: memory is already empty
  }
  notify();
};

export const progressSnapshot = (): ProgressData => {
  load();
  return snapshot;
};

export const useProgress = (): ProgressData =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
