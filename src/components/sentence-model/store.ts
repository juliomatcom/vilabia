'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { acceptGenerated, promptFor } from '@/lib/application/games/frases/generate';
import { blockers, type QualifyFacts } from '@/lib/application/games/frases/qualify';
import { LARGAS_THEME, shuffle, type GameThemeId } from '@/lib/application/games/frases/shared';
import {
  EMPTY_SENTENCES,
  NO_GENERATED,
  type GeneratedPool,
} from '@/lib/application/games/frases/deal';
import { THEMES } from '@/lib/domain/phrases';
import { recentSentences } from '@/components/recent-sentences';
import type { TinyAyaRequest, TinyAyaResponse } from './tiny-aya-protocol';

export const SENTENCE_MODE_KEY = 'vilabia.frases.modo';
export const MAX_READY = 10;
const ZERO_BATCHES_LIMIT = 3;
const LOG = '[vilabia:ai]';

export type SentenceMode = 'prepared' | 'ai';
export type ModelAvailability = 'checking' | 'supported' | 'unsupported';
export type ModelPhase = 'idle' | 'downloading' | 'generating' | 'ready' | 'failed';
export type SentenceModelStatus =
  'checking' | 'unsupported' | 'prepared' | 'failed' | 'downloading' | 'generating' | 'ready';

export type SentenceModelState = {
  readonly mode: SentenceMode;
  readonly availability: ModelAvailability;
  readonly phase: ModelPhase;
  readonly progress: number;
  readonly cached: boolean;
  readonly failure?: string;
  readonly ready: Readonly<Record<string, readonly string[]>>;
  readonly generated: Readonly<Record<string, readonly string[]>>;
};

export type SentenceModelView = {
  readonly mode: SentenceMode;
  readonly availability: ModelAvailability;
  readonly phase: ModelPhase;
  readonly progress: number;
  readonly cached: boolean;
  readonly failure?: string;
  readonly ready: readonly string[];
  readonly generated: readonly string[];
  readonly status: SentenceModelStatus;
  readonly chooseMode: (mode: SentenceMode) => void;
  readonly retry: () => void;
};

type FactsReader = () => Promise<QualifyFacts>;
type WorkerFactory = () => Promise<Worker> | Worker;

const INITIAL: SentenceModelState = {
  mode: 'prepared',
  availability: 'checking',
  phase: 'idle',
  progress: 0,
  cached: false,
  ready: {},
  generated: {},
};

let state: SentenceModelState = INITIAL;
let loadedMode = false;
let storedMode: SentenceMode | undefined;
let checkingStarted = false;
let factsEpoch = 0;

let activeTheme: string | undefined;
let worker: Worker | null = null;
let workerLoaded = false;
let workerEpoch = 0;
let request: { readonly theme: string; readonly prompt: string } | undefined;
let startId = 0;
let activeStarting: number | undefined;
let zeroBatches = 0;
let stoppedUntilRound = false;

let factsReader: FactsReader = async () => {
  const { readBrowserFacts } = await import('./device');
  return readBrowserFacts();
};
let workerFactory: WorkerFactory | undefined;

const listeners = new Set<() => void>();

const publish = (next: SentenceModelState): void => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): SentenceModelState => state;
const getServerSnapshot = (): SentenceModelState => INITIAL;

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const loadStoredMode = (): void => {
  if (loadedMode || typeof window === 'undefined') return;
  loadedMode = true;
  try {
    const raw = localStorage.getItem(SENTENCE_MODE_KEY);
    if (raw === 'prepared' || raw === 'ai') storedMode = raw;
  } catch {
    storedMode = undefined;
  }
};

const notifyFailure = (cause: unknown, message = messageOf(cause)): void => {
  console.error(LOG, `failed while ${state.phase}:`, cause);
  terminateWorker();
  activeStarting = undefined;
  request = undefined;
  publish({ ...state, phase: 'failed', failure: message, progress: 0 });
};

const terminateWorker = (): void => {
  workerEpoch += 1;
  if (worker !== null) {
    worker.terminate();
    worker = null;
  }
  workerLoaded = false;
  request = undefined;
};

const defaultWorkerFactory = async (): Promise<Worker> => {
  const { createTinyAyaWorker } = await import('./tiny-aya-worker-factory');
  return createTinyAyaWorker();
};

const ensureWorker = async (): Promise<Worker> => {
  if (worker !== null) return worker;
  const epoch = workerEpoch;
  console.info(LOG, 'starting worker');
  const created = await (workerFactory ?? defaultWorkerFactory)();
  if (epoch !== workerEpoch) {
    created.terminate();
    throw new Error('El worker de Tiny Aya se detuvo.');
  }
  worker = created;
  workerLoaded = false;
  created.onmessage = (event: MessageEvent<TinyAyaResponse>) => {
    if (worker !== created) return;
    handleResponse(event.data);
  };
  created.onerror = (event: Event) => {
    if (worker !== created) return;
    const errorEvent = event as ErrorEvent;
    const error = errorEvent.error instanceof Error ? errorEvent.error : undefined;
    const message = error?.message ?? errorEvent.message ?? 'Error en el worker de Tiny Aya.';
    notifyFailure(error ?? message, message);
  };
  return created;
};

const pump = (): void => {
  if (state.mode !== 'ai' || state.availability !== 'supported') return;
  if (activeTheme === undefined || activeStarting !== undefined) return;
  if (request !== undefined || state.phase === 'failed' || stoppedUntilRound) return;
  const theme = THEMES.find((candidate) => candidate.id === activeTheme);
  if (theme === undefined) return;
  if ((state.ready[theme.id]?.length ?? 0) >= MAX_READY) {
    if (state.phase !== 'ready') publish({ ...state, phase: 'ready' });
    return;
  }
  const id = ++startId;
  activeStarting = id;
  const epoch = workerEpoch;
  void (async () => {
    try {
      const current = await ensureWorker();
      if (epoch !== workerEpoch) return;
      if (state.mode !== 'ai' || state.availability !== 'supported') return;
      if (activeTheme !== theme.id || request !== undefined) return;
      if ((state.ready[theme.id]?.length ?? 0) >= MAX_READY) return;
      const previous = state.generated[theme.id] ?? EMPTY_SENTENCES;
      const prompt = promptFor(
        theme,
        shuffle(theme.sentences, Math.random).slice(0, 5),
        previous.slice(-10),
      );
      request = { theme: theme.id, prompt };
      publish({
        ...state,
        phase: workerLoaded ? 'generating' : 'downloading',
        progress: workerLoaded ? state.progress : 0,
      });
      const message: TinyAyaRequest = { type: 'generate', prompt };
      current.postMessage(message);
    } catch (error) {
      if (epoch === workerEpoch) notifyFailure(error);
    } finally {
      if (activeStarting === id) activeStarting = undefined;
      if (
        state.mode === 'ai' &&
        state.availability === 'supported' &&
        activeTheme !== undefined &&
        request === undefined
      ) {
        pump();
      }
    }
  })();
};

const handleResponse = (response: TinyAyaResponse): void => {
  if (response.type === 'progress') {
    if (state.mode !== 'ai' || state.availability !== 'supported') return;
    const progress = Math.min(100, Math.max(0, Math.round(response.percent)));
    if (state.phase !== 'downloading' || state.progress !== progress) {
      publish({ ...state, phase: 'downloading', progress });
    }
    return;
  }
  if (response.type === 'loaded') {
    if (!workerLoaded) console.info(LOG, `model loaded in ${response.seconds.toFixed(1)} s`);
    workerLoaded = true;
    publish({
      ...state,
      cached: true,
      ...(request === undefined ? {} : { phase: 'generating' as const, progress: 100 }),
    });
    return;
  }
  if (response.type === 'result') {
    const current = request;
    request = undefined;
    if (current === undefined) return;
    const theme = THEMES.find((candidate) => candidate.id === current.theme);
    if (theme === undefined) {
      pump();
      return;
    }
    const previousGenerated = state.generated[theme.id] ?? EMPTY_SENTENCES;
    const previousReady = state.ready[theme.id] ?? EMPTY_SENTENCES;
    const accepted = acceptGenerated(response.raw, {
      seen: [...theme.sentences, ...recentSentences(), ...previousGenerated],
    });
    console.info(
      LOG,
      `batch for "${theme.id}" in ${response.seconds.toFixed(1)} s: ${accepted.length} accepted`,
      { raw: response.raw, accepted },
    );
    if (accepted.length === 0) {
      zeroBatches += 1;
      if (zeroBatches >= ZERO_BATCHES_LIMIT) stoppedUntilRound = true;
    } else {
      zeroBatches = 0;
    }
    const nextGenerated =
      accepted.length === 0 ? previousGenerated : [...previousGenerated, ...accepted];
    const nextReady = accepted.length === 0 ? previousReady : [...previousReady, ...accepted];
    const nextState: SentenceModelState =
      accepted.length === 0
        ? state
        : {
            ...state,
            ready: { ...state.ready, [theme.id]: nextReady },
            generated: { ...state.generated, [theme.id]: nextGenerated },
          };
    const readyCount = nextReady.length;
    const phase: ModelPhase =
      readyCount >= MAX_READY
        ? 'ready'
        : stoppedUntilRound
          ? readyCount > 0
            ? 'ready'
            : 'generating'
          : 'generating';
    publish({ ...nextState, phase, progress: 100 });
    pump();
    return;
  }
  request = undefined;
  notifyFailure(response.message);
};

const usableFor = (snapshot: SentenceModelState, theme: GameThemeId): boolean => {
  if (theme === LARGAS_THEME) return false;
  if (snapshot.mode !== 'ai' || snapshot.availability !== 'supported') return false;
  if (snapshot.phase === 'failed' || snapshot.phase === 'downloading') return false;
  return snapshot.phase === 'ready' || (snapshot.ready[theme]?.length ?? 0) > 0;
};

const statusFor = (snapshot: SentenceModelState, theme: GameThemeId): SentenceModelStatus => {
  if (snapshot.availability === 'checking') return 'checking';
  if (snapshot.availability === 'unsupported') return 'unsupported';
  if (snapshot.mode === 'prepared') return 'prepared';
  if (snapshot.phase === 'failed') return 'failed';
  if (snapshot.phase === 'downloading') return 'downloading';
  if (
    (snapshot.ready[theme]?.length ?? 0) > 0 ||
    (snapshot.generated[theme]?.length ?? 0) > 0 ||
    snapshot.phase === 'ready'
  ) {
    return 'ready';
  }
  return 'generating';
};

const generatedAvailableFor = (snapshot: SentenceModelState, theme: GameThemeId): boolean =>
  theme !== LARGAS_THEME &&
  snapshot.mode === 'ai' &&
  snapshot.availability === 'supported' &&
  snapshot.phase !== 'failed' &&
  snapshot.phase !== 'downloading';

export const generatedPoolFor = (theme: GameThemeId): GeneratedPool => {
  if (!generatedAvailableFor(state, theme)) return NO_GENERATED;
  return {
    ready: usableFor(state, theme) ? (state.ready[theme] ?? EMPTY_SENTENCES) : EMPTY_SENTENCES,
    all: state.generated[theme] ?? EMPTY_SENTENCES,
  };
};

export const activateSentenceModel = (theme: GameThemeId): void => {
  if (theme === LARGAS_THEME) return;
  loadStoredMode();
  if (activeTheme !== theme) {
    activeTheme = theme;
    zeroBatches = 0;
    stoppedUntilRound = false;
  }
  if (!checkingStarted) {
    checkingStarted = true;
    const epoch = factsEpoch;
    void factsReader()
      .then((facts) => {
        if (epoch !== factsEpoch) return;
        const reasons = blockers(facts);
        if (reasons.length === 0) {
          console.info(LOG, 'device supported', facts);
          const nextMode = storedMode ?? 'ai';
          publish({
            ...state,
            availability: 'supported',
            mode: nextMode,
            cached: facts.modelCached,
          });
          if (nextMode === 'ai') pump();
        } else {
          console.warn(LOG, `device not supported: ${reasons.join('; ')}`, facts);
          terminateWorker();
          publish({
            ...state,
            availability: 'unsupported',
            mode: 'prepared',
            phase: 'idle',
            progress: 0,
          });
        }
      })
      .catch((error: unknown) => {
        if (epoch !== factsEpoch) return;
        console.error(LOG, 'device check failed:', error);
        terminateWorker();
        publish({
          ...state,
          availability: 'unsupported',
          mode: 'prepared',
          phase: 'idle',
          progress: 0,
        });
      });
  }
  if (state.availability === 'supported' && state.mode === 'ai') pump();
};

export const deactivateSentenceModel = (theme: GameThemeId): void => {
  if (activeTheme === theme) activeTheme = undefined;
};

export const chooseMode = (mode: SentenceMode): void => {
  if (mode === 'ai' && state.availability === 'unsupported') return;
  storedMode = mode;
  loadedMode = true;
  try {
    localStorage.setItem(SENTENCE_MODE_KEY, mode);
  } catch {
    // storage blocked: the choice lasts for this visit only
  }
  if (mode === 'prepared') {
    terminateWorker();
    activeStarting = undefined;
    zeroBatches = 0;
    stoppedUntilRound = false;
    publish({
      ...state,
      mode: 'prepared',
      phase: 'idle',
      progress: 0,
      failure: undefined,
      ready: {},
      generated: {},
    });
    return;
  }
  publish({
    ...state,
    mode: 'ai',
    failure: undefined,
    phase: state.phase === 'failed' ? 'idle' : state.phase,
  });
  if (state.availability === 'supported') pump();
};

export const retrySentenceModel = (): void => {
  if (state.mode !== 'ai' || state.availability !== 'supported') return;
  zeroBatches = 0;
  stoppedUntilRound = false;
  publish({ ...state, phase: 'idle', failure: undefined, progress: 0 });
  pump();
};

export const consumeGenerated = (theme: GameThemeId, sentences: readonly string[]): void => {
  if (sentences.length === 0) return;
  const ready = state.ready[theme];
  if (ready === undefined) return;
  const remaining = ready.filter((sentence) => !sentences.includes(sentence));
  if (remaining.length === ready.length) return;
  publish({ ...state, ready: { ...state.ready, [theme]: remaining } });
  pump();
};

export const notifyRound = (theme: GameThemeId): void => {
  if (theme !== activeTheme) return;
  if (stoppedUntilRound) {
    stoppedUntilRound = false;
    zeroBatches = 0;
  }
  if (state.phase === 'failed') return;
  pump();
};

export const useSentenceModel = (theme: GameThemeId): SentenceModelView => {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  useEffect(() => {
    if (theme === LARGAS_THEME) return;
    activateSentenceModel(theme);
    return () => deactivateSentenceModel(theme);
  }, [theme]);
  const usable = usableFor(snapshot, theme);
  const generatedAvailable = generatedAvailableFor(snapshot, theme);
  return {
    mode: snapshot.mode,
    availability: snapshot.availability,
    phase: snapshot.phase,
    progress: snapshot.progress,
    cached: snapshot.cached,
    failure: snapshot.failure,
    ready: usable ? (snapshot.ready[theme] ?? EMPTY_SENTENCES) : EMPTY_SENTENCES,
    generated: generatedAvailable
      ? (snapshot.generated[theme] ?? EMPTY_SENTENCES)
      : EMPTY_SENTENCES,
    status: theme === LARGAS_THEME ? 'prepared' : statusFor(snapshot, theme),
    chooseMode,
    retry: retrySentenceModel,
  };
};

export const configureSentenceModel = ({
  readFacts,
  createWorker,
}: {
  readonly readFacts?: FactsReader;
  readonly createWorker?: WorkerFactory;
}): void => {
  if (readFacts !== undefined) factsReader = readFacts;
  if (createWorker !== undefined) workerFactory = createWorker;
};

export const releaseSentenceModel = (): void => {
  terminateWorker();
  activeStarting = undefined;
  publish({ ...state, phase: 'idle', progress: 0, failure: undefined });
};

export const resetSentenceModel = (): void => {
  factsEpoch += 1;
  terminateWorker();
  activeStarting = undefined;
  state = INITIAL;
  loadedMode = false;
  storedMode = undefined;
  checkingStarted = false;
  activeTheme = undefined;
  zeroBatches = 0;
  stoppedUntilRound = false;
  factsReader = async () => {
    const { readBrowserFacts } = await import('./device');
    return readBrowserFacts();
  };
  workerFactory = undefined;
  listeners.forEach((listener) => listener());
};
