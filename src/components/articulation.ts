'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  articulate,
  clockStart,
  frameAt,
  voiceCue,
  voiceFits,
  type Clip,
} from '@/lib/application/articulation';
import { ENGINE_SILENCE_MS, langFor, MOUTH_LEAD_MS, VOICE_WAIT_MS } from '@/lib/application/speech';
import { DISTINCION, type Dialect, type Phoneme } from '@/lib/domain/g2p';
import { SHAPES, blend, type MouthShape, type ShapeTable, type Sound } from '@/lib/domain/mouth';
import type { Viseme } from '@/lib/domain/viseme';
import { useIdleWeight } from './idle-weight';
import { outputLatencyMs, wakeOutputLatency } from './output-latency';
import { usePlayback, type Playback } from './playback';
import { useVoice, type Voice, type VoiceOptions } from './voice';

export type ArticulationOptions = {
  readonly dialect?: Dialect;
  readonly speed?: number;
  readonly interWordMs?: number;
  readonly holdMs?: number;
  readonly sounds?: readonly Phoneme[];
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

export type Articulation = Playback &
  Clip & {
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
    holdMs,
    sounds,
    crossfadeMs,
    exaggeration,
    shapes = SHAPES,
    idleShape,
    voice,
    mouthLeadMs = MOUTH_LEAD_MS,
  }: ArticulationOptions = {},
): Articulation => {
  const clip = useMemo(
    () => articulate(text, { dialect, speed, interWordMs, holdMs, sounds }),
    [text, dialect, speed, interWordMs, holdMs, sounds],
  );
  const { totalMs } = clip;

  const playback = usePlayback(totalMs);
  const spokenVoice = useVoice({
    lang: langFor(dialect),
    ...voice,
    enabled: voice !== undefined && (voice.enabled ?? true),
  });
  const start = useRef({ id: 0, timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const [waiting, setWaiting] = useState(false);

  const { playFrom, pause: pausePlayback, reset: resetPlayback } = playback;
  const stopVoice = spokenVoice.cancel;
  const say = spokenVoice.speak;
  const pace = spokenVoice.pace;

  const fits = useMemo(() => voiceFits(clip, pace), [clip, pace]);
  // Still scheduled while unmeasured: that first, silent pass is what measures the voice.
  const voiced = spokenVoice.active && fits;
  const heard = voiced && spokenVoice.pace !== undefined && !spokenVoice.measuring;
  const silenced = voice !== undefined && (voice.enabled ?? true) && !heard;

  const unschedule = useCallback(() => {
    clearTimeout(start.current.timer);
    start.current = { id: start.current.id + 1, timer: undefined };
    setWaiting(false);
  }, []);

  const play = useCallback(() => {
    unschedule();
    stopVoice();
    const fromMs = playback.elapsedMs > 0 && playback.elapsedMs < totalMs ? playback.elapsedMs : 0;
    const plan = voiceCue(clip, fromMs);
    const { id } = start.current;
    const startAfter = (positionMs: number, waitMs: number) => {
      clearTimeout(start.current.timer);
      const run = () => {
        setWaiting(false);
        playFrom(positionMs);
      };
      if (waitMs === 0) run();
      else start.current = { id, timer: setTimeout(run, waitMs) };
    };
    const goOnSilently = () => {
      if (start.current.id !== id) return;
      unschedule();
      stopVoice();
      playFrom(fromMs);
    };

    if (voiced) wakeOutputLatency();
    const speaking =
      voiced &&
      plan.cue !== undefined &&
      say({
        ...plan.cue,
        onStart: () => {
          if (start.current.id !== id) return;
          const soundDelayMs = ENGINE_SILENCE_MS + outputLatencyMs();
          const { positionMs, waitMs } = clockStart(plan, { soundDelayMs, mouthLeadMs });
          startAfter(positionMs, waitMs);
        },
        onFail: goOnSilently,
      });
    if (!speaking) {
      playFrom(fromMs);
      return;
    }
    setWaiting(true);
    start.current = { id, timer: setTimeout(goOnSilently, VOICE_WAIT_MS) };
  }, [
    playback.elapsedMs,
    totalMs,
    playFrom,
    unschedule,
    stopVoice,
    say,
    voiced,
    clip,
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

  const playing = playback.playing || waiting;
  const position = Math.min(playback.elapsedMs, totalMs);
  const frame = frameAt(clip, position, { crossfadeMs, speed, exaggeration, shapes });
  const idleWeight = useIdleWeight(!playing && idleShape !== undefined);
  const shape =
    idleShape === undefined || idleWeight === 0
      ? frame.shape
      : blend(frame.shape, idleShape, idleWeight);

  return {
    ...clip,
    position,
    shape,
    label: frame.viseme,
    sound: frame.sound,
    ...playback,
    playing,
    play,
    pause,
    reset,
    voice: spokenVoice,
    silenced,
  };
};
