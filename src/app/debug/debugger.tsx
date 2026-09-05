'use client';

import { useEffect, useMemo, useState } from 'react';
import { DISTINCION, SESEO, toIpa, toPhonemes } from '@/lib/g2p';
import { durationMs, toTimeline } from '@/lib/timing';
import { toVisemes, type Viseme } from '@/lib/viseme';
import { Legend } from './legend';
import { Mouth } from './mouth';

const PRESETS: readonly {
  readonly words: readonly string[];
  readonly title: string;
  readonly hint: string;
}[] = [
  {
    words: ['pala', 'bala', 'mala'],
    title: 'Identical on the lips',
    hint: 'p, b and m close the lips the same way. Nothing on the face tells them apart. This is what the game asks the learner to guess.',
  },
  {
    words: ['tala'],
    title: 'The odd one out',
    hint: 'The t is made with the tongue behind the teeth, so the first shape differs from the three above. An easy option in a hard round.',
  },
  {
    words: ['casa', 'caza'],
    title: 'The tongue gives it away',
    hint: 'In Spain the z is said with the tongue between the teeth, so you can see it. Turn on seseo and the two words become identical — that is how they are said in Latin America.',
  },
  {
    words: ['pero', 'perro'],
    title: 'Same shapes, different length',
    hint: 'One tap versus a trill. The mouth positions match, only the timing differs — look at the bar widths, not the shapes.',
  },
  {
    words: ['chico', 'llave', 'pingüino', 'gato negro'],
    title: 'Everything else',
    hint: 'Spelling that does not match pronunciation: ch is one sound, ll is one sound, the u in pingüino is heard but the u in guerra is not.',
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

  const { ipa, timeline, totalMs } = useMemo(() => {
    const words = toPhonemes(text, seseo ? SESEO : DISTINCION);
    const entries = toTimeline(toVisemes(words), { speed });
    return { ipa: toIpa(words), timeline: entries, totalMs: durationMs(entries) };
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
      <header className="flex flex-col gap-3">
        <h1 className="text-2xl font-semibold">Viseme debug</h1>
        <p className="text-sm opacity-80">
          Type a word and watch what a lipreader would see. The library turns spelling into sounds,
          sounds into mouth shapes, and mouth shapes into a timed clip. This page shows all three
          steps at once.
        </p>
        <ol className="flex flex-col gap-1 text-sm opacity-70">
          <li>
            <strong>1. Sounds.</strong> Spelling lies — <em>hola</em> has a silent h, <em>queso</em>{' '}
            has no w sound. The letters are converted to the sounds actually spoken, written in the
            phonetic alphabet below. The mark ˈ sits before the stressed syllable and the dots split
            syllables.
          </li>
          <li>
            <strong>2. Mouth shapes.</strong> Each sound becomes one of fourteen shapes. Several
            sounds share a shape, because the mouth cannot show everything the ear hears — that is
            the entire difficulty of lipreading, and the game is built on it.
          </li>
          <li>
            <strong>3. Timing.</strong> Each shape gets a duration. Stressed syllables are held
            longer, and a repeated shape is held once instead of twice.
          </li>
        </ol>
        <p className="text-xs opacity-60">
          The drawing is deliberately crude and snaps between shapes. It is here to check the data,
          not the artwork — real photographed frames replace it later.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <input
          aria-label="Text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="rounded border border-current/20 px-3 py-2 text-lg"
        />
        <div className="flex flex-col gap-3">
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
              <p className="text-xs opacity-60">{group.hint}</p>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label
            className="flex items-center gap-2"
            title="Latin American pronunciation: z and soft c sound like s"
          >
            <input
              type="checkbox"
              checked={seseo}
              onChange={(event) => setSeseo(event.target.checked)}
            />
            seseo
          </label>
          <label className="flex items-center gap-2">
            speed x{speed.toFixed(2)}
            <input
              aria-label="Speed"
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
            {playing ? 'playing…' : 'play'}
          </button>
          <span className="opacity-70">{totalMs} ms</span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <Mouth viseme={activeViseme(timeline, playing ? elapsedMs : totalMs)} />
        <p className="font-mono text-sm">/{ipa}/</p>
        <p className="text-xs opacity-60">The sounds, in the phonetic alphabet</p>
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

      <p className="-mt-4 text-xs opacity-60">
        Each block is one mouth shape. Its width is how long the shape is held, so wide blocks are
        slow sounds and narrow ones are quick. Rest at both ends is the closed mouth before and
        after the word.
      </p>

      <Legend />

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
    </main>
  );
};
