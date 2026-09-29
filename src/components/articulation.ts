'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { DISTINCION, toPhonemes, type Dialect, type Word } from '@/lib/g2p';
import {
  shapeAt,
  SHAPES,
  soundAt,
  type MouthOptions,
  type MouthShape,
  type ShapeTable,
  type Sound,
} from '@/lib/mouth';
import { canFit, langFor, MOUTH_LEAD_MS } from '@/lib/speech';
import {
  durationMs,
  speechSpan,
  spokenMs,
  toTimeline,
  toWordSpans,
  type Span,
  type TimelineEntry,
  type WordSpan,
} from '@/lib/timing';
import { toVisemes, type Viseme, type VisemeSegment } from '@/lib/viseme';
import { usePlayback, type Playback } from './playback';
import { useVoice, type Voice, type VoiceOptions } from './voice';

export type ArticulationOptions = {
  readonly dialect?: Dialect;
  readonly speed?: number;
  readonly interWordMs?: number;
  readonly stressFactor?: number;
  readonly finalFactor?: number;
  readonly crossfadeMs?: number;
  readonly exaggeration?: number;
  readonly shapes?: ShapeTable;
  /** Shown while not playing, instead of the pipeline's own rest/pause shape. Omit for pipeline-accurate output (e.g. `/debug`). */
  readonly idleShape?: MouthShape;
  /** Omit for a silent player. Present means spoken, unless `enabled` says otherwise. */
  readonly voice?: VoiceOptions;
  /** How far the mouth runs ahead of the voice, as real articulation leads its own sound. */
  readonly mouthLeadMs?: number;
};

export type Articulation = Playback & {
  readonly words: readonly Word[];
  readonly segments: readonly VisemeSegment[];
  readonly timeline: readonly TimelineEntry[];
  readonly wordSpans: readonly WordSpan[];
  readonly totalMs: number;
  readonly speech: Span;
  /** Time the voice has to fill: the speech span minus the pauses between words. */
  readonly spokenMs: number;
  readonly position: number;
  readonly shape: MouthShape;
  readonly label: Viseme;
  readonly sound: Sound;
  readonly voice: Voice;
  /**
   * The voice was asked for but will not be heard: no voice available, or this clip is
   * outside what the engine can stretch to. Silence beats a sound off the lips.
   */
  readonly silenced: boolean;
};

export const useArticulation = (
  text: string,
  {
    dialect = DISTINCION,
    speed = 1,
    interWordMs,
    stressFactor,
    finalFactor,
    crossfadeMs,
    exaggeration,
    shapes = SHAPES,
    idleShape,
    voice,
    mouthLeadMs = MOUTH_LEAD_MS,
  }: ArticulationOptions = {},
): Articulation => {
  const {
    words,
    segments,
    timeline,
    wordSpans,
    totalMs,
    speech,
    spokenMs: spoken,
  } = useMemo(() => {
    const parsed = toPhonemes(text, dialect);
    const mapped = toVisemes(parsed);
    const shaping = { speed, interWordMs, stressFactor, finalFactor };
    const entries = toTimeline(mapped, shaping);
    const spans = toWordSpans(mapped, shaping);
    return {
      words: parsed,
      segments: mapped,
      timeline: entries,
      wordSpans: spans,
      totalMs: durationMs(entries),
      speech: speechSpan(entries),
      spokenMs: spokenMs(spans),
    };
  }, [text, dialect, speed, interWordMs, stressFactor, finalFactor]);

  const playback = usePlayback(totalMs);
  const spokenVoice = useVoice({
    lang: langFor(dialect),
    ...voice,
    enabled: voice !== undefined && (voice.enabled ?? true),
  });
  const timers = useRef<readonly ReturnType<typeof setTimeout>[]>([]);

  const { playFrom, pause: pausePlayback, reset: resetPlayback } = playback;
  const stopVoice = spokenVoice.cancel;
  const say = spokenVoice.speak;
  const latencyMs = spokenVoice.latencyMs;
  const pace = spokenVoice.pace;

  // Every word has to fit, or the clip is spoken with one word out of step with the mouth.
  const fits = useMemo(
    () =>
      wordSpans.every((span, index) =>
        canFit({
          syllables: words[index]?.syllables.length ?? 0,
          targetMs: span.endMs - span.startMs,
          pace,
        }),
      ),
    [wordSpans, words, pace],
  );
  // Still scheduled while unmeasured: that first, silent pass is what measures the voice.
  const voiced = spokenVoice.active && fits;
  const heard = voiced && spokenVoice.pace !== undefined && !spokenVoice.measuring;
  const silenced = voice !== undefined && (voice.enabled ?? true) && !heard;

  const unschedule = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  /**
   * The timeline is the clock. Each word's audio is fired when the clock reaches that word,
   * minus what the engine takes to start speaking. Nothing the voice does moves the clock.
   */
  const play = useCallback(() => {
    unschedule();
    stopVoice();
    const from = playback.elapsedMs > 0 && playback.elapsedMs < totalMs ? playback.elapsedMs : 0;
    const pending = wordSpans
      .map((span, index) => ({
        word: words[index],
        targetMs: span.endMs - span.startMs,
        heardAt: span.startMs + mouthLeadMs,
        dueAt: span.startMs + mouthLeadMs - latencyMs,
      }))
      .filter((word) => word.word !== undefined && word.heardAt >= from);

    // The clock waits only if the first word could not be launched early enough to be on time.
    const offset = voiced
      ? Math.max(0, from - Math.min(...pending.map((word) => word.dueAt), from))
      : 0;

    const schedule = (run: () => void, at: number) => setTimeout(run, Math.max(0, at));

    timers.current = voiced
      ? pending.map((word) =>
          schedule(
            () =>
              say({
                text: word.word!.text,
                syllables: word.word!.syllables.length,
                targetMs: word.targetMs,
              }),
            word.dueAt - from + offset,
          ),
        )
      : [];

    if (offset === 0) playFrom(from);
    else timers.current = [...timers.current, schedule(() => playFrom(from), offset)];
  }, [
    playback.elapsedMs,
    totalMs,
    playFrom,
    unschedule,
    stopVoice,
    say,
    voiced,
    latencyMs,
    wordSpans,
    words,
    mouthLeadMs,
  ]);

  const pause = useCallback(() => {
    unschedule();
    stopVoice();
    pausePlayback();
  }, [unschedule, stopVoice, pausePlayback]);

  const reset = useCallback(() => {
    unschedule();
    stopVoice();
    resetPlayback();
  }, [unschedule, stopVoice, resetPlayback]);

  useEffect(
    () => () => {
      unschedule();
      stopVoice();
    },
    [text, unschedule, stopVoice],
  );

  const playing = playback.playing;
  const position = Math.min(playback.elapsedMs, totalMs);
  const scaledCrossfade = crossfadeMs === undefined ? undefined : crossfadeMs / speed;
  const mouthOptions: MouthOptions = { crossfadeMs: scaledCrossfade, exaggeration, shapes };
  const shape =
    !playing && idleShape !== undefined ? idleShape : shapeAt(timeline, position, mouthOptions);
  const sound = soundAt(timeline, position);
  const label =
    timeline.find((entry) => position >= entry.startMs && position < entry.endMs)?.viseme ?? 'REST';

  return {
    words,
    segments,
    timeline,
    wordSpans,
    totalMs,
    speech,
    spokenMs: spoken,
    position,
    shape,
    label,
    sound,
    ...playback,
    playing,
    play,
    pause,
    reset,
    voice: spokenVoice,
    silenced,
  };
};
