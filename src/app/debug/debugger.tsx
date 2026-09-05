'use client';

import { useEffect, useMemo, useState } from 'react';
import { DISTINCION, SESEO, toIpa, toPhonemes } from '@/lib/g2p';
import { durationMs, toTimeline } from '@/lib/timing';
import { toVisemes, type Viseme } from '@/lib/viseme';
import { Mouth } from './mouth';

const PRESETS: readonly (readonly string[])[] = [
  ['pala', 'bala', 'mala', 'tala'],
  ['casa', 'caza', 'pero', 'perro'],
  ['chico', 'llave', 'pingüino', 'gato negro'],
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
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">Viseme debug</h1>
        <p className="text-sm opacity-70">
          Throwaway view over lib/g2p → lib/viseme → lib/timing. Deleted when the real player lands.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        <input
          aria-label="Text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="rounded border border-current/20 px-3 py-2 text-lg"
        />
        <div className="flex flex-wrap gap-2">
          {PRESETS.flat().map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setText(preset)}
              className="rounded border border-current/20 px-2 py-1 text-sm hover:bg-current/10"
            >
              {preset}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-6 text-sm">
          <label className="flex items-center gap-2">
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
