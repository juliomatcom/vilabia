'use client';

import { useMemo } from 'react';
import { DISTINCION, toPhonemes, type Dialect, type Word } from '@/lib/g2p';
import { shapeAt, SHAPES, type MouthOptions, type MouthShape } from '@/lib/mouth';
import {
  durationMs,
  toTimeline,
  toWordSpans,
  type TimelineEntry,
  type WordSpan,
} from '@/lib/timing';
import { toVisemes, type Viseme, type VisemeSegment } from '@/lib/viseme';
import { usePlayback, type Playback } from './playback';

export type ArticulationOptions = {
  readonly dialect?: Dialect;
  readonly speed?: number;
  readonly interWordMs?: number;
  readonly crossfadeMs?: number;
  readonly exaggeration?: number;
  readonly shapes?: Readonly<Record<Viseme, MouthShape>>;
  /** Shown while not playing, instead of the pipeline's own rest/pause shape. Omit for pipeline-accurate output (e.g. `/debug`). */
  readonly idleShape?: MouthShape;
};

export type Articulation = Playback & {
  readonly words: readonly Word[];
  readonly segments: readonly VisemeSegment[];
  readonly timeline: readonly TimelineEntry[];
  readonly wordSpans: readonly WordSpan[];
  readonly totalMs: number;
  readonly position: number;
  readonly shape: MouthShape;
  readonly label: Viseme;
};

export const useArticulation = (
  text: string,
  {
    dialect = DISTINCION,
    speed = 1,
    interWordMs,
    crossfadeMs,
    exaggeration,
    shapes = SHAPES,
    idleShape,
  }: ArticulationOptions = {},
): Articulation => {
  const { words, segments, timeline, wordSpans, totalMs } = useMemo(() => {
    const parsed = toPhonemes(text, dialect);
    const mapped = toVisemes(parsed);
    const entries = toTimeline(mapped, { speed, interWordMs });
    return {
      words: parsed,
      segments: mapped,
      timeline: entries,
      wordSpans: toWordSpans(mapped, { speed, interWordMs }),
      totalMs: durationMs(entries),
    };
  }, [text, dialect, speed, interWordMs]);

  const playback = usePlayback(totalMs);
  const position = Math.min(playback.elapsedMs, totalMs);
  const mouthOptions: MouthOptions = {
    crossfadeMs: crossfadeMs === undefined ? undefined : crossfadeMs / speed,
    exaggeration,
    shapes,
  };
  const shape =
    !playback.playing && idleShape !== undefined
      ? idleShape
      : shapeAt(timeline, position, mouthOptions);
  const label =
    timeline.find((entry) => position >= entry.startMs && position < entry.endMs)?.viseme ?? 'REST';

  return { words, segments, timeline, wordSpans, totalMs, position, shape, label, ...playback };
};
