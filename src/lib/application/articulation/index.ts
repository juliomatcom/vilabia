import { canFit, type Pace } from '@/lib/application/speech';
import { DISTINCION, toPhonemes, type Dialect, type Phoneme, type Word } from '@/lib/domain/g2p';
import {
  SHAPES,
  shapeAt,
  soundAt,
  type MouthShape,
  type ShapeTable,
  type Sound,
} from '@/lib/domain/mouth';
import {
  durationMs,
  speechSpan,
  spokenLength,
  stretchSpeech,
  toTimeline,
  toWordSpans,
  type Span,
  type TimelineEntry,
  type WordSpan,
} from '@/lib/domain/timing';
import { toVisemes, type Viseme, type VisemeSegment } from '@/lib/domain/viseme';

export type ClipOptions = {
  readonly dialect?: Dialect;
  readonly speed?: number;
  readonly interWordMs?: number;
  readonly holdMs?: number;
  readonly sounds?: readonly Phoneme[];
};

/** Everything the pipeline derives from one text: sounds, visemes, and when each is shown. */
export type Clip = {
  readonly text: string;
  readonly words: readonly Word[];
  readonly segments: readonly VisemeSegment[];
  readonly timeline: readonly TimelineEntry[];
  readonly wordSpans: readonly WordSpan[];
  readonly totalMs: number;
  readonly speech: Span;
};

export const articulate = (
  text: string,
  { dialect = DISTINCION, speed = 1, interWordMs, holdMs, sounds }: ClipOptions = {},
): Clip => {
  const words: readonly Word[] =
    sounds === undefined
      ? toPhonemes(text, dialect)
      : [{ text, syllables: [{ phonemes: sounds, stressed: true }] }];
  const segments = toVisemes(words);
  const timed = toTimeline(segments, { speed, interWordMs });
  const timeline = holdMs === undefined ? timed : stretchSpeech(timed, holdMs);
  const wordSpans = toWordSpans(segments, { speed, interWordMs });
  return {
    text,
    words,
    segments,
    timeline,
    wordSpans,
    totalMs: durationMs(timeline),
    speech: speechSpan(timeline),
  };
};

export type FrameOptions = {
  /** Transition at x1; it scales with `speed` like every duration. */
  readonly crossfadeMs?: number;
  readonly speed?: number;
  readonly exaggeration?: number;
  readonly shapes?: ShapeTable;
};

export type Frame = {
  readonly shape: MouthShape;
  readonly sound: Sound;
  readonly viseme: Viseme;
};

/** What the mouth shows `elapsedMs` into the clip. */
export const frameAt = (
  clip: Clip,
  elapsedMs: number,
  { crossfadeMs, speed = 1, exaggeration, shapes = SHAPES }: FrameOptions = {},
): Frame => ({
  shape: shapeAt(clip.timeline, elapsedMs, {
    crossfadeMs: crossfadeMs === undefined ? undefined : crossfadeMs / speed,
    exaggeration,
    shapes,
  }),
  sound: soundAt(clip.timeline, elapsedMs),
  viseme:
    clip.timeline.find((entry) => elapsedMs >= entry.startMs && elapsedMs < entry.endMs)?.viseme ??
    'REST',
});

const syllablesIn = (words: readonly Word[]): number => spokenLength(toVisemes(words));

export const voiceFits = (clip: Clip, pace: Pace | undefined): boolean =>
  canFit({
    syllables: syllablesIn(clip.words),
    targetMs: clip.speech.endMs - clip.speech.startMs,
    pace,
  });

/** What the voice says. */
export type Cue = {
  readonly text: string;
  readonly syllables: number;
  readonly targetMs: number;
};

export type CuePlan = {
  readonly cue?: Cue;
  /** Where in the clip the first spoken word begins. */
  readonly wordMs: number;
  /** Closed-mouth time before that word the clock may use up while the sound arrives. */
  readonly restMs: number;
};

/** Punctuation inside the sentence makes the voice pause where the mouth does not. */
const unpaused = (text: string): string => text.replace(/[,;:.…]+(?=\s)/g, '');

/**
 * One utterance for everything still to be said: an engine asked word by word cuts each
 * word off with the next. Resuming inside a word says that word again.
 */
export const voiceCue = (clip: Clip, fromMs: number): CuePlan => {
  const first = clip.wordSpans.findIndex((span) => span.endMs > fromMs);
  const span = clip.wordSpans[first];
  if (span === undefined) return { wordMs: fromMs, restMs: 0 };
  const words = clip.words.slice(first);
  return {
    cue: {
      text: first === 0 ? unpaused(clip.text) : words.map((word) => word.text).join(' '),
      syllables: syllablesIn(words),
      targetMs: clip.speech.endMs - span.startMs,
    },
    wordMs: span.startMs,
    restMs: first === 0 ? span.startMs : 0,
  };
};

/**
 * When the clock starts, counted from the moment the engine reports it is speaking, so that
 * the first word moves the lips `mouthLeadMs` before it is heard.
 */
export const clockStart = (
  { wordMs, restMs }: CuePlan,
  { soundDelayMs, mouthLeadMs }: { readonly soundDelayMs: number; readonly mouthLeadMs: number },
): { readonly positionMs: number; readonly waitMs: number } => {
  const spareMs = soundDelayMs - mouthLeadMs - restMs;
  return {
    positionMs: wordMs - restMs + Math.max(0, -spareMs),
    waitMs: Math.max(0, spareMs),
  };
};
