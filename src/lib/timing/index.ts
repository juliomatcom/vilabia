import type { Viseme, VisemeSegment } from '@/lib/viseme';
import { BASE_MS, INTER_WORD_MS, LEAD_IN_MS, STRESS_FACTOR, TAIL_MS } from './durations';

export { BASE_MS, STRESS_FACTOR, LEAD_IN_MS, TAIL_MS, INTER_WORD_MS } from './durations';

export type TimelineEntry = {
  readonly viseme: Viseme;
  readonly startMs: number;
  readonly endMs: number;
};

export type TimingOptions = {
  readonly speed?: number;
  readonly leadInMs?: number;
  readonly tailMs?: number;
  readonly interWordMs?: number;
};

type Hold = {
  readonly viseme: Viseme;
  readonly ms: number;
};

const holdFor = (segment: VisemeSegment): number =>
  BASE_MS[segment.phoneme] * (segment.stressed ? STRESS_FACTOR : 1);

const toHolds = (segments: readonly VisemeSegment[], interWordMs: number): readonly Hold[] =>
  segments.reduce<readonly Hold[]>((holds, segment, index) => {
    const ms = holdFor(segment);
    const boundary = segment.startsWord && index > 0 && interWordMs > 0;
    const open = boundary ? undefined : holds[holds.length - 1];
    const pause: readonly Hold[] = boundary ? [{ viseme: 'REST', ms: interWordMs }] : [];
    return open !== undefined && open.viseme === segment.viseme
      ? [...holds.slice(0, -1), { viseme: open.viseme, ms: open.ms + ms }]
      : [...holds, ...pause, { viseme: segment.viseme, ms }];
  }, []);

const framed = (holds: readonly Hold[], leadInMs: number, tailMs: number): readonly Hold[] =>
  holds.length === 0
    ? []
    : [{ viseme: 'REST', ms: leadInMs }, ...holds, { viseme: 'REST', ms: tailMs }];

export const toTimeline = (
  segments: readonly VisemeSegment[],
  {
    speed = 1,
    leadInMs = LEAD_IN_MS,
    tailMs = TAIL_MS,
    interWordMs = INTER_WORD_MS,
  }: TimingOptions = {},
): readonly TimelineEntry[] => {
  if (speed <= 0) throw new RangeError('speed must be greater than 0');
  return framed(toHolds(segments, interWordMs), leadInMs, tailMs).reduce<{
    readonly entries: readonly TimelineEntry[];
    readonly elapsedMs: number;
  }>(
    ({ entries, elapsedMs }, hold) => {
      const endMs = elapsedMs + hold.ms;
      return {
        entries: [
          ...entries,
          {
            viseme: hold.viseme,
            startMs: Math.round(elapsedMs / speed),
            endMs: Math.round(endMs / speed),
          },
        ],
        elapsedMs: endMs,
      };
    },
    { entries: [], elapsedMs: 0 },
  ).entries;
};

export const durationMs = (timeline: readonly TimelineEntry[]): number =>
  timeline[timeline.length - 1]?.endMs ?? 0;
