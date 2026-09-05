'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { DISTINCION, SESEO, toIpa, toPhonemes } from '@/lib/g2p';
import { SHAPES, shapeAt, type MouthShape } from '@/lib/mouth';
import { CROSSFADE_MS, layersAt } from '@/lib/render';
import { INTER_WORD_MS, durationMs, toTimeline } from '@/lib/timing';
import { toVisemes, type Viseme } from '@/lib/viseme';
import { Legend } from './legend';
import { Tuner } from './tuner';
import { Face } from '@/components/face';
import { ParametricMouth } from '@/components/parametric-mouth';
import { NotationKey, Rich } from './rich-text';
import { Stage } from './stage';

const PRESETS: readonly {
  readonly words: readonly string[];
  readonly title: string;
  readonly hint: string;
}[] = [
  {
    words: ['pala', 'bala', 'mala'],
    title: 'Idénticas en los labios',
    hint: 'Los sonidos /p/, /b/ y /m/ cierran los labios igual. Nada en la cara los distingue. Esto es justo lo que el juego pide adivinar.',
  },
  {
    words: ['tala'],
    title: 'La que se sale',
    hint: 'La /t/ se articula con la lengua detrás de los dientes, así que la primera forma es distinta de las tres anteriores. La opción fácil dentro de una ronda difícil.',
  },
  {
    words: ['casa', 'caza'],
    title: 'La lengua la delata',
    hint: 'En España la letra ⟨z⟩ se pronuncia /θ/, con la lengua entre los dientes, así que se ve. Activa el seseo y pasa a pronunciarse /s/: las dos palabras se vuelven idénticas, como en América Latina.',
  },
  {
    words: ['pero', 'perro'],
    title: 'Mismas formas, distinta duración',
    hint: 'Vibrante simple /ɾ/ frente a vibrante múltiple /r/. Las posiciones de la boca coinciden y solo cambia la duración: fíjate en el ancho de los bloques, no en las formas.',
  },
  {
    words: ['chico', 'llave', 'pingüino', 'gato negro'],
    title: 'El resto',
    hint: 'Ortografía que no coincide con la pronunciación: ⟨ch⟩ es un solo sonido /tʃ/, ⟨ll⟩ es un solo sonido /ʝ/, la ⟨u⟩ de pingüino se oye y la de guerra no.',
  },
];

export const Debugger = () => {
  const [text, setText] = useState('pala');
  const [seseo, setSeseo] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [crossfade, setCrossfade] = useState(CROSSFADE_MS);
  const [exaggeration, setExaggeration] = useState(1);
  const [pause, setPause] = useState(INTER_WORD_MS);
  const [face, setFace] = useState(true);
  const [shapes, setShapes] = useState<Readonly<Record<Viseme, MouthShape>>>(SHAPES);
  const [playing, setPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [run, setRun] = useState(0);
  const origin = useRef(0);

  const { words, ipa, segments, timeline, totalMs } = useMemo(() => {
    const parsed = toPhonemes(text, seseo ? SESEO : DISTINCION);
    const mapped = toVisemes(parsed);
    const entries = toTimeline(mapped, { speed, interWordMs: pause });
    return {
      words: parsed,
      ipa: toIpa(parsed),
      segments: mapped,
      timeline: entries,
      totalMs: durationMs(entries),
    };
  }, [text, seseo, speed, pause]);

  useEffect(() => {
    if (!playing) return;
    const startedAt = performance.now() - origin.current;
    const frame = { id: 0 };
    const tick = () => {
      const value = performance.now() - startedAt;
      if (value >= totalMs) {
        setElapsedMs(totalMs);
        setPlaying(false);
        return;
      }
      setElapsedMs(value);
      frame.id = requestAnimationFrame(tick);
    };
    frame.id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.id);
  }, [playing, run, totalMs]);

  const position = Math.min(elapsedMs, totalMs);
  const layers = layersAt(timeline, position, { crossfadeMs: crossfade / speed });

  const load = (next: string) => {
    origin.current = 0;
    setText(next);
    setElapsedMs(0);
    setPlaying(false);
  };

  const startAt = (ms: number) => {
    origin.current = ms;
    setElapsedMs(ms);
    setRun((value) => value + 1);
    setPlaying(true);
  };

  const play = () => startAt(0);

  const resume = () =>
    playing ? setPlaying(false) : startAt(elapsedMs >= totalMs ? 0 : elapsedMs);

  const seekTo = (ms: number) => {
    origin.current = ms;
    setElapsedMs(ms);
    setRun((value) => value + 1);
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Debugger visemas</h1>
        <NotationKey />
        <p className="max-w-3xl text-sm opacity-80">
          Escribe una palabra y pulsa Enter para reproducirla. Esta es la herramienta de pruebas de
          la librería: cada panel de abajo es un módulo del proceso y muestra lo que ese módulo ha
          producido para la palabra escrita, indicando el archivo del que sale.
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="flex flex-col items-center gap-3">
          {(() => {
            const drawn = shapeAt(timeline, position, {
              crossfadeMs: crossfade / speed,
              exaggeration,
              shapes,
            });
            const label = layers[layers.length - 1]?.viseme ?? 'REST';
            return face ? (
              <Face shape={drawn} label={label} className="w-full max-w-sm" />
            ) : (
              <ParametricMouth shape={drawn} label={label} className="w-full max-w-md" />
            );
          })()}
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <button
              type="button"
              onClick={play}
              className="rounded-md border border-zinc-300 bg-white px-5 py-2 font-medium text-zinc-900 shadow-sm transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 focus-visible:outline-none dark:border-zinc-200 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
            >
              <span className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M8 5v14l11-7z" />
                </svg>
                {playing ? 'Hablando…' : 'Hablar'}
              </span>
            </button>
            <button
              type="button"
              onClick={resume}
              className="rounded border border-current/20 px-3 py-1 hover:bg-current/10"
            >
              {playing ? 'pausa' : position > 0 && position < totalMs ? 'continuar' : 'repetir'}
            </button>
            <span className="font-mono opacity-70">
              {Math.round(position)} / {totalMs} ms
            </span>
          </div>

          <div className="flex h-12 w-full overflow-hidden rounded border border-current/20">
            {timeline.map((entry) => {
              const active = position >= entry.startMs && position < entry.endMs;
              return (
                <button
                  key={entry.startMs}
                  type="button"
                  onClick={() => seekTo((entry.startMs + entry.endMs) / 2)}
                  style={{ width: `${((entry.endMs - entry.startMs) / totalMs) * 100}%` }}
                  className={`flex items-center justify-center overflow-hidden border-r border-current/20 text-[10px] hover:bg-current/20 ${
                    active ? 'bg-current/30 font-semibold' : 'bg-current/5'
                  }`}
                  title={`${entry.viseme} ${entry.startMs}–${entry.endMs} ms`}
                >
                  {entry.viseme}
                </button>
              );
            })}
          </div>
          <p className="text-xs opacity-60">
            El ancho de cada bloque es el tiempo que se mantiene la forma: los bloques anchos son
            sonidos lentos y los estrechos, rápidos. Pulsa un bloque para saltar a esa postura y
            verla quieta.
          </p>
        </section>

        <aside className="flex flex-col gap-4 rounded border border-current/15 p-4">
          <h2 className="text-sm font-semibold">Ajustes</h2>

          <label className="flex flex-col gap-1 text-sm">
            <span>Palabra</span>
            <input
              value={text}
              onChange={(event) => load(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') play();
              }}
              className="rounded border border-current/20 px-3 py-2 text-lg"
            />
          </label>

          <div className="flex flex-col gap-3 text-sm">
            <label
              className="flex items-center gap-2"
              title="Dibujar la cara entera o solo la boca"
            >
              <input
                type="checkbox"
                checked={face}
                onChange={(event) => setFace(event.target.checked)}
              />
              2D cara
            </label>
            <label
              className="flex items-center gap-2"
              title="Pronunciación de América Latina: la z y la c suave suenan como s"
            >
              <input
                type="checkbox"
                checked={seseo}
                onChange={(event) => setSeseo(event.target.checked)}
              />
              seseo
            </label>
            <label className="flex flex-col gap-1">
              <span>velocidad x{speed.toFixed(2)}</span>
              <input
                aria-label="Velocidad"
                type="range"
                min={0.5}
                max={2}
                step={0.05}
                value={speed}
                onChange={(event) => setSpeed(Number(event.target.value))}
              />
            </label>
            <label
              className="flex flex-col gap-1"
              title="Cuánto se solapan una forma y la siguiente"
            >
              <span>pausa entre palabras {pause} ms</span>
              <input
                aria-label="Pausa entre palabras"
                type="range"
                min={0}
                max={400}
                step={10}
                value={pause}
                onChange={(event) => setPause(Number(event.target.value))}
              />
            </label>
            <label className="flex flex-col gap-1">
              <span>exageración x{exaggeration.toFixed(2)}</span>
              <input
                aria-label="Exageración"
                type="range"
                min={0.5}
                max={1.6}
                step={0.1}
                value={exaggeration}
                onChange={(event) => setExaggeration(Number(event.target.value))}
              />
            </label>
            <label
              className="flex flex-col gap-1"
              title="Cuánto se solapan una forma y la siguiente"
            >
              <span>transición {Math.round(crossfade)} ms</span>
              <input
                aria-label="Transición"
                type="range"
                min={0}
                max={250}
                step={10}
                value={crossfade}
                onChange={(event) => setCrossfade(Number(event.target.value))}
              />
            </label>
          </div>

          <div className="flex flex-col gap-1 border-t border-current/15 pt-3">
            <h3 className="text-sm font-semibold">Capas visibles</h3>
            <ul aria-label="Capas visibles" className="flex gap-3 font-mono text-xs">
              {layers.map((layer) => (
                <li key={layer.viseme} style={{ opacity: 0.35 + layer.opacity * 0.65 }}>
                  {layer.viseme} {Math.round(layer.opacity * 100)}%
                </li>
              ))}
            </ul>
            <p className="text-xs opacity-60">
              Forma que se está dibujando y cuánto se ve. Durante una transición aparecen dos formas
              solapadas y sus porcentajes suman 100.
            </p>
          </div>
        </aside>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Stage
          index={1}
          title="Sonidos"
          module="src/lib/g2p"
          fn="toPhonemes(text, dialect)"
          page="wiki-llm/g2p.md"
          blurb="La ortografía se convierte en los sonidos que de verdad se pronuncian: la ⟨h⟩ no suena, ⟨qu⟩ es un solo sonido /k/, ⟨rr⟩ es un solo sonido /r/. El signo ˈ va delante de la sílaba tónica y los puntos separan sílabas. El dialecto se aplica aquí: es la única etapa que cambia con el seseo."
        >
          <p className="font-mono text-lg">/{ipa}/</p>
          <div className="flex flex-wrap gap-2">
            {words.flatMap((word) =>
              word.syllables.map((syllable, index) => (
                <span
                  key={`${word.text}-${index}`}
                  className={`rounded px-2 py-1 font-mono text-sm ${
                    syllable.stressed ? 'bg-current/20 font-semibold' : 'bg-current/5'
                  }`}
                  title={syllable.stressed ? 'sílaba tónica' : 'sílaba átona'}
                >
                  {syllable.phonemes.join('')}
                </span>
              )),
            )}
          </div>
        </Stage>

        <Stage
          index={2}
          title="Formas de la boca"
          module="src/lib/viseme"
          fn="toVisemes(words)"
          page="wiki-llm/visemes.md"
          blurb="Cada sonido recibe una de las catorce formas. Varios sonidos comparten forma — /p/, /b/ y /m/ son la misma — y esa coincidencia es justo lo que hace difícil la lectura labial y lo que el juego pone a prueba. Aquí todavía no interviene el tiempo."
        >
          <ul aria-label="Sonido a forma" className="flex flex-wrap gap-2">
            {segments.map((segment, index) => (
              <li
                key={`${segment.phoneme}-${index}`}
                className="flex items-center gap-2 rounded border border-current/15 px-2 py-1 text-xs"
              >
                <span className="font-mono text-sm italic">/{segment.phoneme}/</span>
                <span className="opacity-40">→</span>
                <span className="font-mono opacity-80">{segment.viseme}</span>
              </li>
            ))}
          </ul>
        </Stage>

        <Stage
          index={3}
          title="Tiempos"
          module="src/lib/timing"
          fn="toTimeline(segments, { speed })"
          page="wiki-llm/timing.md"
          blurb="Cada forma recibe una duración en milisegundos. La transición solapa cada forma con la siguiente y se escala con la velocidad, igual que las duraciones. Las sílabas tónicas se mantienen más tiempo, una forma repetida se mantiene una sola vez y el reposo enmarca la palabra por delante y por detrás."
        >
          <ol className="grid grid-cols-2 gap-x-6 font-mono text-xs">
            {timeline.map((entry) => (
              <li key={entry.startMs} className="flex justify-between gap-2">
                <span>{entry.viseme}</span>
                <span className="opacity-60">
                  {entry.startMs}–{entry.endMs}
                </span>
              </li>
            ))}
          </ol>
        </Stage>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Palabras que merece la pena probar</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PRESETS.map((group) => (
            <div key={group.title} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-1">
                {group.words.map((word) => (
                  <button
                    key={word}
                    type="button"
                    onClick={() => load(word)}
                    className="rounded border border-current/20 px-2 py-0.5 text-sm hover:bg-current/10"
                  >
                    {word}
                  </button>
                ))}
              </div>
              <p className="text-xs font-medium">{group.title}</p>
              <p className="text-xs opacity-60">
                <Rich text={group.hint} />
              </p>
            </div>
          ))}
        </div>
      </section>

      <Tuner
        shapes={shapes}
        onChange={(viseme, shape) => setShapes({ ...shapes, [viseme]: shape })}
        onReset={() => setShapes(SHAPES)}
      />

      <Legend />
    </main>
  );
};
