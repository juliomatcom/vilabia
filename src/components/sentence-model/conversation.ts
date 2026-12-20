'use client';

import { useEffect, useRef, useState } from 'react';
import {
  acceptLine,
  kindFor,
  maxWordsFor,
  messagesFor,
  safeLine,
  type Kind,
  type Turn,
} from '@/lib/application/games/conversacion';
import { blockers } from '@/lib/application/games/frases/qualify';
import { readBrowserFacts } from './device';
import type { TinyAyaRequest, TinyAyaResponse } from './tiny-aya-protocol';

export type ConversationAvailability = 'checking' | 'supported' | 'unsupported';

export type GeneratedLine = {
  readonly kind: Kind;
  readonly line: string;
  readonly reserve: boolean;
  readonly raw: readonly string[];
  readonly attempts: number;
  readonly seconds: number;
  readonly maxWords: number;
};

export type ConversationFailure = {
  readonly phase: 'load' | 'turn';
  readonly message: string;
};

export type ConversationModel = {
  readonly availability: ConversationAvailability;
  readonly blockers: readonly string[];
  readonly cached: boolean;
  readonly ready: boolean;
  readonly loading: boolean;
  readonly progress: number;
  readonly loadSeconds?: number;
  readonly generating: boolean;
  readonly failure?: ConversationFailure;
  readonly start: () => Promise<void>;
  readonly nextLine: (
    turns: readonly Turn[],
    plan: readonly Kind[],
  ) => Promise<GeneratedLine | undefined>;
  readonly retry: () => Promise<GeneratedLine | undefined>;
};

type Pending = {
  readonly expect: 'loaded' | 'result';
  readonly resolve: (response: TinyAyaResponse) => void;
};

type LineContext = {
  readonly turns: readonly Turn[];
  readonly plan: readonly Kind[];
};

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

export const useConversation = (): ConversationModel => {
  const [availability, setAvailability] = useState<ConversationAvailability>('checking');
  const [blockerList, setBlockerList] = useState<readonly string[]>([]);
  const [cached, setCached] = useState(false);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadSeconds, setLoadSeconds] = useState<number>();
  const [generating, setGenerating] = useState(false);
  const [failure, setFailure] = useState<ConversationFailure>();
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<Pending | null>(null);
  const cancelledRef = useRef(false);
  const loadedRef = useRef(false);
  const loadPromiseRef = useRef<Promise<boolean> | null>(null);
  const failureRef = useRef<ConversationFailure | undefined>(undefined);
  const pendingContextRef = useRef<LineContext | undefined>(undefined);

  const recordFailure = (next: ConversationFailure | undefined): void => {
    failureRef.current = next;
    setFailure(next);
  };

  useEffect(() => {
    let cancelled = false;
    void readBrowserFacts()
      .then((facts) => {
        if (cancelled) return;
        const reasons = blockers(facts);
        setBlockerList(reasons);
        setCached(facts.modelCached);
        setAvailability(reasons.length === 0 ? 'supported' : 'unsupported');
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setBlockerList([messageOf(cause)]);
        setAvailability('unsupported');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
      const pending = pendingRef.current;
      pendingRef.current = null;
      pending?.resolve({ type: 'error', message: 'Conversación cerrada.' });
      workerRef.current?.terminate();
      workerRef.current = null;
      loadedRef.current = false;
    };
  }, []);

  const dropWorker = (): void => {
    workerRef.current?.terminate();
    workerRef.current = null;
    loadedRef.current = false;
  };

  const ensureWorker = async (): Promise<Worker> => {
    if (workerRef.current !== null) return workerRef.current;
    const { createTinyAyaWorker } = await import('./tiny-aya-worker-factory');
    if (cancelledRef.current) throw new Error('Conversación cerrada.');
    const worker = createTinyAyaWorker();
    worker.onmessage = (event: MessageEvent<TinyAyaResponse>) => {
      const response = event.data;
      if (response.type === 'progress') {
        setProgress(Math.min(100, Math.max(0, Math.round(response.percent))));
        return;
      }
      if (response.type === 'loaded') {
        loadedRef.current = true;
        if (response.seconds > 0) setLoadSeconds(response.seconds);
        setProgress(100);
        if (pendingRef.current?.expect === 'loaded') {
          const pending = pendingRef.current;
          pendingRef.current = null;
          pending.resolve(response);
        }
        return;
      }
      const pending = pendingRef.current;
      pendingRef.current = null;
      pending?.resolve(response);
    };
    worker.onerror = (event) => {
      const errorEvent = event as ErrorEvent;
      const cause = errorEvent.error instanceof Error ? errorEvent.error : undefined;
      const message = cause?.message ?? errorEvent.message ?? 'Error en el worker de Tiny Aya.';
      const pending = pendingRef.current;
      pendingRef.current = null;
      pending?.resolve({ type: 'error', message });
      if (workerRef.current === worker) {
        worker.terminate();
        workerRef.current = null;
        loadedRef.current = false;
      }
    };
    workerRef.current = worker;
    return worker;
  };

  const send = (
    worker: Worker,
    message: TinyAyaRequest,
    expect: Pending['expect'],
  ): Promise<TinyAyaResponse> =>
    new Promise((resolve) => {
      pendingRef.current = { expect, resolve };
      worker.postMessage(message);
    });

  const ensureLoaded = async (): Promise<boolean> => {
    if (loadedRef.current) return true;
    if (loadPromiseRef.current !== null) return loadPromiseRef.current;
    const run = async (): Promise<boolean> => {
      setLoading(true);
      setProgress(0);
      recordFailure(undefined);
      try {
        const worker = await ensureWorker();
        if (cancelledRef.current) return false;
        const response = await send(worker, { type: 'load' }, 'loaded');
        if (cancelledRef.current) return false;
        if (response.type === 'error') {
          recordFailure({ phase: 'load', message: response.message });
          dropWorker();
          setLoading(false);
          return false;
        }
        if (response.type !== 'loaded') {
          recordFailure({ phase: 'load', message: 'No se pudo cargar el modelo.' });
          dropWorker();
          setLoading(false);
          return false;
        }
        loadedRef.current = true;
        setReady(true);
        setProgress(100);
        setLoading(false);
        return true;
      } catch (cause) {
        if (cancelledRef.current) return false;
        recordFailure({ phase: 'load', message: messageOf(cause) });
        dropWorker();
        setLoading(false);
        return false;
      }
    };
    const promise = run().finally(() => {
      loadPromiseRef.current = null;
    });
    loadPromiseRef.current = promise;
    return promise;
  };

  const runLine = async (
    turns: readonly Turn[],
    plan: readonly Kind[],
  ): Promise<GeneratedLine | undefined> => {
    setGenerating(true);
    recordFailure(undefined);
    const loadedOk = await ensureLoaded();
    if (cancelledRef.current) return undefined;
    if (!loadedOk) {
      pendingContextRef.current = { turns, plan };
      setGenerating(false);
      return undefined;
    }
    const kind = kindFor(turns, plan);
    const maxWords = maxWordsFor(turns);
    const messages = messagesFor(turns, kind);
    const previous = turns.map((turn) => turn.line);
    const raw: string[] = [];
    let seconds = 0;
    try {
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        const worker = await ensureWorker();
        if (cancelledRef.current) return undefined;
        const response = await send(worker, { type: 'chat', messages, maxNewTokens: 48 }, 'result');
        if (cancelledRef.current) return undefined;
        if (response.type === 'error') {
          pendingContextRef.current = { turns, plan };
          recordFailure({ phase: 'turn', message: response.message });
          setGenerating(false);
          return undefined;
        }
        if (response.type !== 'result') continue;
        raw.push(response.raw);
        seconds += response.seconds;
        const line = acceptLine(response.raw, { previous, maxWords, kind });
        if (line !== undefined) {
          pendingContextRef.current = undefined;
          recordFailure(undefined);
          setGenerating(false);
          return { kind, line, reserve: false, raw, attempts: attempt, seconds, maxWords };
        }
      }
      const line = safeLine(previous, kind);
      pendingContextRef.current = undefined;
      recordFailure(undefined);
      setGenerating(false);
      return { kind, line, reserve: true, raw, attempts: 3, seconds, maxWords };
    } catch (cause) {
      if (cancelledRef.current) return undefined;
      pendingContextRef.current = { turns, plan };
      recordFailure({ phase: 'turn', message: messageOf(cause) });
      setGenerating(false);
      return undefined;
    }
  };

  const start = async (): Promise<void> => {
    await ensureLoaded();
  };

  const nextLine = async (
    turns: readonly Turn[],
    plan: readonly Kind[],
  ): Promise<GeneratedLine | undefined> => runLine(turns, plan);

  const retry = async (): Promise<GeneratedLine | undefined> => {
    const context = pendingContextRef.current;
    if (context !== undefined) return runLine(context.turns, context.plan);
    if (failureRef.current?.phase === 'load') {
      await ensureLoaded();
      return undefined;
    }
    return undefined;
  };

  return {
    availability,
    blockers: blockerList,
    cached,
    ready,
    loading,
    progress,
    loadSeconds,
    generating,
    failure,
    start,
    nextLine,
    retry,
  };
};
