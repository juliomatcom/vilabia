'use client';

import { useEffect, useMemo, useState } from 'react';
import { DISTINCION, SESEO, toIpa, toPhonemes } from '@/lib/g2p';
import { durationMs, toTimeline } from '@/lib/timing';
import { toVisemes, type Viseme } from '@/lib/viseme';
import { Legend } from './legend';
import { Mouth } from './mouth';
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

const activeViseme = (
  timeline: readonly { viseme: Viseme; startMs: number; endMs: number }[],
  elapsedMs: number,
): Viseme => timeline.find((entry) => elapsedMs < entry.endMs)?.viseme ?? 'REST';

export const Debugger = () => {
  const [text, setText] = useState('pala');
  const [seseo, setSeseo] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const { words, ipa, segments, timeline, totalMs } = useMemo(() => {
    const parsed = toPhonemes(text, seseo ? SESEO : DISTINCION);
    const mapped = toVisemes(parsed);
    const entries = toTimeline(mapped, { speed });
    return {
      words: parsed,
      ipa: toIpa(parsed),
      segments: mapped,
      timeline: entries,
      totalMs: durationMs(entries),
    };
  }, [text, seseo, speed]);

  useEffect(() => {
    if (!playing) return;
    const startedAt = performance.now();
    const frame = { id: 0 };
    const tick = () => {
      const value = performance.now() - startedAt;
      setElapsedMs(value);
      if (value >= totalMs) {
        setPlaying(false);
        return;
      }
      frame.id = requestAnimationFrame(tick);
    };
    frame.id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.id);
  }, [playing, totalMs]);

  const play = () => {
    setElapsedMs(0);
    setPlaying(true);
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Depurador de visemas</h1>
        <NotationKey />
        <p className="text-sm opacity-80">
          Escribe una palabra y pulsa Enter para reproducirla. Esta es la herramienta de pruebas de
          la librería: cada panel de abajo es un módulo del proceso y muestra lo que ese módulo ha
          producido para la palabra escrita, indicando el archivo del que sale.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <input
          aria-label="Texto"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') play();
          }}
          className="rounded border border-current/20 px-3 py-2 text-lg"
        />
        <div className="flex flex-wrap items-center gap-6 text-sm">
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
          <label className="flex items-center gap-2">
            velocidad x{speed.toFixed(2)}
            <input
              aria-label="Velocidad"
              type="range"
              min={0.5}
              max={2}
              step={0.25}
              value={speed}
              onChange={(event) => setSpeed(Number(event.target.value))}
            />
          </label>
          <button
            type="button"
            onClick={play}
            className="rounded border border-current/20 px-3 py-1 hover:bg-current/10"
          >
            {playing ? 'reproduciendo…' : 'reproducir'}
          </button>
          <span className="opacity-70">{totalMs} ms</span>
        </div>
      </div>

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
        blurb="Cada forma recibe una duración en milisegundos. Las sílabas tónicas se mantienen más tiempo, una forma repetida se mantiene una sola vez y el reposo enmarca la palabra por delante y por detrás. La velocidad escala el eje temporal y nunca cambia las formas."
      >
        <div className="flex flex-col items-center gap-2">
          <Mouth viseme={activeViseme(timeline, playing ? elapsedMs : totalMs)} />
        </div>

        <div className="flex h-12 w-full overflow-hidden rounded border border-current/20">
          {timeline.map((entry) => {
            const active = playing && elapsedMs >= entry.startMs && elapsedMs < entry.endMs;
            return (
              <div
                key={entry.startMs}
                style={{ width: `${((entry.endMs - entry.startMs) / totalMs) * 100}%` }}
                className={`flex items-center justify-center overflow-hidden border-r border-current/20 text-[10px] ${
                  active ? 'bg-current/30 font-semibold' : 'bg-current/5'
                }`}
                title={`${entry.viseme} ${entry.startMs}–${entry.endMs} ms`}
              >
                {entry.viseme}
              </div>
            );
          })}
        </div>
        <p className="text-xs opacity-60">
          El ancho de cada bloque es el tiempo que se mantiene la forma: los bloques anchos son
          sonidos lentos y los estrechos, rápidos. El dibujo de arriba es esquemático y salta entre
          formas: sirve para comprobar los datos, no el aspecto.
        </p>

        <ol className="grid grid-cols-2 gap-x-6 font-mono text-xs sm:grid-cols-3">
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

      <div className="flex flex-col gap-3">
        <h2 className="text-base font-semibold">Palabras que merece la pena probar</h2>
        {PRESETS.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="text-sm font-medium">{group.title}</span>
              {group.words.map((word) => (
                <button
                  key={word}
                  type="button"
                  onClick={() => setText(word)}
                  className="rounded border border-current/20 px-2 py-1 text-sm hover:bg-current/10"
                >
                  {word}
                </button>
              ))}
            </div>
            <p className="text-xs opacity-60">
              <Rich text={group.hint} />
            </p>
          </div>
        ))}
      </div>

      <Legend />
    </main>
  );
};
