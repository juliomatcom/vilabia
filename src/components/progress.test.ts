import { act, renderHook } from '@testing-library/react';
import {
  PROGRESS_KEY,
  progressSnapshot,
  recordAdivina,
  recordDificultad,
  recordSilabaCompleted,
  recordSilabaOpened,
  recordTema,
  recordVelocidad,
  resetProgress,
  useProgress,
} from './progress';
import { SYLLABLE_GROUPS } from '@/lib/domain/phrases';
import { syllableKey } from '@/lib/application/progress';

const stored = (): unknown => {
  const raw = localStorage.getItem(PROGRESS_KEY);
  return raw === null ? null : JSON.parse(raw);
};

describe('progress store', () => {
  beforeEach(() => {
    resetProgress();
    try {
      localStorage.clear();
    } catch {
      // unavailable
    }
  });

  afterEach(() => resetProgress());

  it('starts empty and persists every game action under version 1', () => {
    const { result } = renderHook(() => useProgress());
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();

    act(() => {
      recordAdivina(3, true);
      recordSilabaOpened(syllableKey(SYLLABLE_GROUPS[0]!));
      recordSilabaCompleted(syllableKey(SYLLABLE_GROUPS[0]!));
      recordTema('que-frase-dijo', 'saludos', 4, true);
    });

    expect(stored()).toMatchObject({ version: 1 });
    expect(result.current.adivina).toEqual({ level: 4, completed: false });
    expect(result.current.silabas.current).toBe(syllableKey(SYLLABLE_GROUPS[0]!));
    expect(result.current.silabas.completed).toEqual([syllableKey(SYLLABLE_GROUPS[0]!)]);
    expect(result.current.temas['que-frase-dijo']?.['saludos']).toEqual({
      level: 5,
      completed: false,
    });
  });

  it('ignores a wrong answer and keeps the stored progress', () => {
    act(() => recordAdivina(2, true));
    const before = progressSnapshot();
    act(() => {
      recordAdivina(2, false);
      recordTema('ordena-la-frase', 'casa', 3, false);
    });
    expect(progressSnapshot()).toBe(before);
    expect(stored()).toMatchObject({ adivina: { level: 3 } });
  });

  it('syncs from another tab through the storage event', () => {
    const { result } = renderHook(() => useProgress());
    const otherTab = {
      version: 1,
      adivina: { level: 7, completed: false },
      silabas: { completed: [], current: null },
    };
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: PROGRESS_KEY, newValue: JSON.stringify(otherTab) }),
      );
    });
    expect(result.current.adivina.level).toBe(7);
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: PROGRESS_KEY, newValue: null }));
    });
    expect(result.current.adivina.level).toBe(1);
  });

  it('persists per-game speed and difficulty and clears them on reset', () => {
    const { result } = renderHook(() => useProgress());
    expect(result.current.ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1,
      dificultad: 0,
    });

    act(() => {
      recordVelocidad('adivina-la-palabra', 1.5);
      recordDificultad('adivina-la-palabra', -5);
      recordVelocidad('ordena-la-frase', 0.75);
      recordVelocidad('juego-libre', 2);
      recordDificultad('juego-libre', 5);
    });

    expect(result.current.ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1.5,
      dificultad: -5,
    });
    expect(result.current.ajustes['ordena-la-frase']).toEqual({
      velocidad: 0.75,
      dificultad: 0,
    });
    expect(result.current.ajustes['juego-libre']).toEqual({ velocidad: 2 });
    expect(result.current.ajustes['frases-por-silaba']).toEqual({
      velocidad: 1,
      dificultad: 0,
    });
    expect(stored()).toMatchObject({
      version: 1,
      ajustes: {
        'adivina-la-palabra': { velocidad: 1.5, dificultad: -5 },
        'juego-libre': { velocidad: 2 },
      },
    });

    act(() => resetProgress());
    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    expect(progressSnapshot().ajustes['adivina-la-palabra']).toEqual({
      velocidad: 1,
      dificultad: 0,
    });
    expect(progressSnapshot().ajustes['juego-libre']).toEqual({ velocidad: 1 });
  });

  it('ignores invalid settings and syncs them from another tab', () => {
    const { result } = renderHook(() => useProgress());
    const before = progressSnapshot();
    act(() => {
      recordVelocidad('adivina-la-palabra', 9);
      recordDificultad('adivina-la-palabra', 2);
      recordDificultad('juego-libre', 5);
    });
    expect(progressSnapshot()).toBe(before);

    const otherTab = {
      version: 1,
      ajustes: {
        'que-frase-dijo': { velocidad: 1.25, dificultad: 5 },
        'juego-libre': { velocidad: 0.5 },
      },
    };
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: PROGRESS_KEY, newValue: JSON.stringify(otherTab) }),
      );
    });
    expect(result.current.ajustes['que-frase-dijo']).toEqual({
      velocidad: 1.25,
      dificultad: 5,
    });
    expect(result.current.ajustes['juego-libre']).toEqual({ velocidad: 0.5 });
  });

  it('ignores corrupt storage and resets only its own key', () => {
    localStorage.setItem('vilabia.frases.vistas', '["hola"]');
    localStorage.setItem('vilabia-theme', 'dark');
    localStorage.setItem(PROGRESS_KEY, '{bad json');
    const { result } = renderHook(() => useProgress());
    expect(result.current.adivina.level).toBe(1);

    act(() => recordAdivina(1, true));
    act(() => resetProgress());

    expect(localStorage.getItem(PROGRESS_KEY)).toBeNull();
    expect(localStorage.getItem('vilabia.frases.vistas')).toBe('["hola"]');
    expect(localStorage.getItem('vilabia-theme')).toBe('dark');
    expect(progressSnapshot().adivina.level).toBe(1);
  });
});
