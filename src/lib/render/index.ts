import type { TimelineEntry } from '@/lib/timing';
import type { Viseme } from '@/lib/viseme';

export type Layer = {
  readonly viseme: Viseme;
  readonly opacity: number;
};

export type CrossfadeOptions = {
  readonly crossfadeMs?: number;
};

export const CROSSFADE_MS = 70;

const entryAt = (
  timeline: readonly TimelineEntry[],
  elapsedMs: number,
): { readonly entry: TimelineEntry; readonly index: number } | undefined => {
  const index = timeline.findIndex((candidate) => elapsedMs < candidate.endMs);
  const entry = index === -1 ? timeline[timeline.length - 1] : timeline[index];
  return entry === undefined
    ? undefined
    : { entry, index: index === -1 ? timeline.length - 1 : index };
};

export const layersAt = (
  timeline: readonly TimelineEntry[],
  elapsedMs: number,
  { crossfadeMs = CROSSFADE_MS }: CrossfadeOptions = {},
): readonly Layer[] => {
  const found = entryAt(timeline, elapsedMs);
  if (found === undefined) return [];

  const { entry, index } = found;
  const previous = timeline[index - 1];
  const span = Math.min(crossfadeMs, (entry.endMs - entry.startMs) / 2);
  const into = elapsedMs - entry.startMs;

  return previous === undefined || span <= 0 || into >= span || into < 0
    ? [{ viseme: entry.viseme, opacity: 1 }]
    : [
        { viseme: previous.viseme, opacity: 1 - into / span },
        { viseme: entry.viseme, opacity: into / span },
      ];
};
