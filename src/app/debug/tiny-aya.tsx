'use client';

import { useEffect, useRef, useState } from 'react';
import { acceptGenerated, promptFor } from '@/lib/application/games/frases/generate';
import { shuffle } from '@/lib/application/games/frases/shared';
import { THEMES, type PhraseTheme } from '@/lib/domain/phrases';
import type {
  TinyAyaRequest,
  TinyAyaResponse,
} from '@/components/sentence-model/tiny-aya-protocol';

type Support = 'checking' | 'ready' | 'unsupported';

type GpuAdapter = {
  readonly features: { has: (feature: string) => boolean };
};

type Gpu = {
  readonly requestAdapter: () => Promise<GpuAdapter | null>;
};

const GPU_MISSING =
  'WebGPU no está disponible en este navegador. Prueba en un navegador de escritorio en http://localhost:3000/debug.';

const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const gpuOf = (): Gpu | undefined => (navigator as unknown as { readonly gpu?: Gpu }).gpu;

const checkWebGpu = async (): Promise<string | undefined> => {
  const gpu = gpuOf();
  if (gpu === undefined) return GPU_MISSING;
  let adapter: GpuAdapter | null;
  try {
    adapter = await gpu.requestAdapter();
  } catch (error) {
    return `No se pudo consultar WebGPU: ${messageOf(error)}`;
  }
  if (adapter === null) return 'No hay ningún adaptador WebGPU disponible en este equipo.';
  if (!adapter.features.has('shader-f16')) {
    return 'La GPU no admite shader-f16, necesario para ejecutar Tiny Aya.';
  }
  return undefined;
};

export const TinyAya = () => {
  const [support, setSupport] = useState<Support>('checking');
  const [themeId, setThemeId] = useState(THEMES[0]?.id ?? '');
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadSeconds, setLoadSeconds] = useState<number>();
  const [generateSeconds, setGenerateSeconds] = useState<number>();
  const [raw, setRaw] = useState('');
  const [accepted, setAccepted] = useState<readonly string[]>([]);
  const [message, setMessage] = useState<string>();
  const workerRef = useRef<Worker | null>(null);
  const activeThemeRef = useRef<PhraseTheme | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void checkWebGpu().then((error) => {
      if (cancelled) return;
      if (error === undefined) {
        setSupport('ready');
      } else {
        setSupport('unsupported');
        setMessage(error);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () => () => {
      workerRef.current?.terminate();
      workerRef.current = null;
    },
    [],
  );

  const ensureWorker = async (): Promise<Worker> => {
    if (workerRef.current !== null) return workerRef.current;
    const { createTinyAyaWorker } =
      await import('@/components/sentence-model/tiny-aya-worker-factory');
    const worker = createTinyAyaWorker();
    worker.onmessage = (event: MessageEvent<TinyAyaResponse>) => {
      const response = event.data;
      if (response.type === 'progress') {
        setProgress(response.percent);
        return;
      }
      if (response.type === 'loaded') {
        setLoadSeconds(response.seconds);
        setProgress(100);
        return;
      }
      if (response.type === 'result') {
        setGenerateSeconds(response.seconds);
        setRaw(response.raw);
        const theme = activeThemeRef.current;
        setAccepted(
          theme === undefined ? [] : acceptGenerated(response.raw, { seen: theme.sentences }),
        );
        setRunning(false);
        return;
      }
      setMessage(response.message);
      setRunning(false);
    };
    worker.onerror = (event) => {
      const error = event.error instanceof Error ? event.error : undefined;
      setMessage(error?.message ?? event.message ?? 'Error en el worker de Tiny Aya.');
      setRunning(false);
      worker.terminate();
      workerRef.current = null;
    };
    workerRef.current = worker;
    return worker;
  };

  const theme = THEMES.find((candidate) => candidate.id === themeId);

  const start = () => {
    if (support !== 'ready' || running || theme === undefined) return;
    setRunning(true);
    setProgress(0);
    setLoadSeconds(undefined);
    setGenerateSeconds(undefined);
    setRaw('');
    setAccepted([]);
    setMessage(undefined);
    activeThemeRef.current = theme;
    const examples = shuffle(theme.sentences, Math.random).slice(0, 5);
    const request: TinyAyaRequest = { type: 'generate', prompt: promptFor(theme, examples, []) };
    void ensureWorker().then(
      (worker) => worker.postMessage(request),
      (error: unknown) => {
        setMessage(messageOf(error));
        setRunning(false);
      },
    );
  };

  return (
    <section className="flex flex-col gap-3 rounded border border-current/15 p-4">
      <header className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">Tiny Aya — prueba de generación</h2>
        <p className="max-w-3xl text-sm opacity-70">
          Prueba local del modelo Tiny Aya en el navegador. Solo corre en un navegador de escritorio
          con WebGPU y shader-f16, en localhost o https. La primera carga descarga el modelo y lo
          guarda en caché.
        </p>
      </header>

      <div className="flex flex-wrap items-end gap-3 text-sm">
        <label className="flex flex-col gap-1">
          <span>Tema</span>
          <select
            aria-label="Tema"
            value={themeId}
            onChange={(event) => setThemeId(event.target.value)}
            disabled={running}
            className="rounded border border-current/20 bg-transparent px-2 py-1"
          >
            {THEMES.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          onClick={start}
          disabled={support !== 'ready' || running}
          className="rounded border border-current/30 px-4 py-1.5 font-medium hover:bg-current/10 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {running ? 'Generando…' : 'Generar'}
        </button>
        {support === 'checking' && <span className="text-xs opacity-60">Comprobando WebGPU…</span>}
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-3 font-mono text-xs">
        <dt className="opacity-60">Descarga</dt>
        <dd>{progress} %</dd>
        <dt className="opacity-60">Carga</dt>
        <dd>{loadSeconds === undefined ? '—' : `${loadSeconds.toFixed(1)} s`}</dd>
        <dt className="opacity-60">Generación</dt>
        <dd>{generateSeconds === undefined ? '—' : `${generateSeconds.toFixed(1)} s`}</dd>
      </dl>

      {message !== undefined && (
        <p
          role="alert"
          className="rounded border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm whitespace-pre-wrap"
        >
          {message}
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold">Líneas crudas</h3>
          <pre className="min-h-24 rounded border border-current/15 p-3 font-mono text-xs whitespace-pre-wrap">
            {raw.length > 0 ? raw : '—'}
          </pre>
        </div>
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold">Líneas aceptadas</h3>
          <pre className="min-h-24 rounded border border-current/15 p-3 font-mono text-xs whitespace-pre-wrap">
            {accepted.length > 0 ? accepted.join('\n') : '—'}
          </pre>
        </div>
      </div>
    </section>
  );
};
