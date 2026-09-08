'use client';

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  CALIBRATION_WORDS,
  MAX_LATENCY_MS,
  NEUTRAL_RATE,
  fitPace,
  pickVoice,
  rateFor,
  type Gender,
  type Pace,
  type Sample,
  type VoiceInfo,
} from '@/lib/speech';

export type SpeakRequest = {
  readonly text: string;
  readonly lang: string;
  readonly rate: number;
  readonly volume: number;
  readonly voice: VoiceInfo;
  readonly onStart: () => void;
  readonly onEnd: () => void;
};

export type Speaker = {
  readonly supported: boolean;
  readonly voices: () => readonly VoiceInfo[];
  readonly subscribe: (listener: () => void) => () => void;
  readonly speak: (request: SpeakRequest) => void;
  readonly cancel: () => void;
};

export type VoiceMeasurement = {
  readonly voice: string;
  readonly rate: number;
  readonly targetMs: number;
  readonly measuredMs: number;
  /** What the voice spent speaking: `measuredMs` minus the overhead it adds to every utterance. */
  readonly spokenMs: number;
  /** `spokenMs` against the time the clip gave it. Positive means the voice ran long. */
  readonly driftMs: number;
  readonly syllablesPerSecond: number;
  readonly overheadMs: number;
  readonly latencyMs: number;
};

export type VoiceOptions = {
  readonly enabled?: boolean;
  readonly lang?: string;
  readonly name?: string;
  readonly gender?: Gender;
  readonly volume?: number;
  readonly onMeasure?: (measurement: VoiceMeasurement) => void;
  readonly speaker?: Speaker;
};

export type Utterance = {
  readonly text: string;
  readonly syllables: number;
  readonly targetMs: number;
};

export type Voice = {
  readonly supported: boolean;
  readonly available: readonly VoiceInfo[];
  readonly selected?: VoiceInfo;
  /** Whether a `speak` would actually be heard: enabled, supported, audible, voice found. */
  readonly active: boolean;
  /** Measured once per voice and then fixed, so the same clip always sounds the same. */
  readonly pace?: Pace;
  /** A silent measuring pass is running; this clip plays without sound. */
  readonly measuring: boolean;
  /** What this engine takes between `speak()` and the first sound, as measured so far. */
  readonly latencyMs: number;
  readonly speak: (utterance: Utterance) => boolean;
  readonly cancel: () => void;
  /** Drops what was learned about the current voice. Call when the voice changes. */
  readonly forget: () => void;
};

const NO_VOICES: readonly VoiceInfo[] = [];

const clampLatency = (ms: number): number => Math.min(MAX_LATENCY_MS, Math.max(0, ms));

const STORE_KEY = 'vilabia.voice.pace';

type Store = Readonly<Record<string, Pace>>;

const readStore = (): Store => {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? '{}') as Store;
  } catch {
    return {};
  }
};

/** Measuring costs a silent pass, so what a voice reveals is kept for its next session. */
const writePace = (name: string, pace: Pace) => {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({ ...readStore(), [name]: pace }));
  } catch {
    return;
  }
};

const forgetStored = () => {
  try {
    localStorage.removeItem(STORE_KEY);
  } catch {
    return;
  }
};

const MUTE_KEY = 'vilabia.voice.muted';

const muteState = { value: undefined as boolean | undefined };
const muteListeners = new Set<() => void>();

const readMuted = (): boolean => {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
};

const getMuted = (): boolean => {
  muteState.value ??= readMuted();
  return muteState.value;
};

const subscribeMuted = (listener: () => void): (() => void) => {
  muteListeners.add(listener);
  return () => {
    muteListeners.delete(listener);
  };
};

/** One app-wide voice mute, shared by every `Player`, persisted per device, unmuted by default. */
export const setMuted = (value: boolean) => {
  muteState.value = value;
  try {
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
  } catch {
    // no persistence in private mode; muteState carries it for the session
  }
  muteListeners.forEach((listener) => listener());
};

export const useMuted = (): readonly [boolean, (value: boolean) => void] => [
  useSyncExternalStore(subscribeMuted, getMuted, () => false),
  setMuted,
];

export const SILENT_SPEAKER: Speaker = {
  supported: false,
  voices: () => NO_VOICES,
  subscribe: () => () => {},
  speak: () => {},
  cancel: () => {},
};

const describe = ({ name, lang, localService }: SpeechSynthesisVoice): VoiceInfo => ({
  name,
  lang,
  localService,
});

const createBrowserSpeaker = (synth: SpeechSynthesis): Speaker => {
  const cache = { native: [] as readonly SpeechSynthesisVoice[], info: NO_VOICES };
  const listeners = new Set<() => void>();
  const pending = { timer: undefined as ReturnType<typeof setTimeout> | undefined };

  const refresh = () => {
    const native = synth.getVoices();
    const same =
      native.length === cache.native.length &&
      native.every((voice, index) => voice.name === cache.native[index]?.name);
    if (same) return;
    cache.native = native;
    cache.info = native.map(describe);
    listeners.forEach((listener) => listener());
  };

  synth.addEventListener('voiceschanged', refresh);
  refresh();

  const clearPending = () => {
    clearTimeout(pending.timer);
    pending.timer = undefined;
  };

  return {
    supported: true,
    voices: () => cache.info,
    subscribe: (listener) => {
      listeners.add(listener);
      refresh();
      return () => {
        listeners.delete(listener);
      };
    },
    speak: ({ text, lang, rate, volume, voice, onStart, onEnd }) => {
      clearPending();
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      utterance.volume = volume;
      const native = cache.native.find((candidate) => candidate.name === voice.name);
      if (native !== undefined) utterance.voice = native;
      utterance.onstart = onStart;
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
      // Chrome drops an utterance queued in the same task as cancel().
      pending.timer = setTimeout(() => {
        pending.timer = undefined;
        synth.speak(utterance);
      }, 0);
    },
    cancel: () => {
      clearPending();
      synth.cancel();
    },
  };
};

const singleton = { speaker: undefined as Speaker | undefined };

export const browserSpeaker = (): Speaker => {
  if (typeof window === 'undefined' || window.speechSynthesis === undefined) return SILENT_SPEAKER;
  singleton.speaker ??= createBrowserSpeaker(window.speechSynthesis);
  return singleton.speaker;
};

export const useVoices = (speaker: Speaker = browserSpeaker()): readonly VoiceInfo[] =>
  useSyncExternalStore(speaker.subscribe, speaker.voices, () => NO_VOICES);

const useSupported = (speaker: Speaker): boolean =>
  useSyncExternalStore(
    speaker.subscribe,
    () => speaker.supported,
    () => false,
  );

export const useVoice = ({
  enabled = true,
  lang = 'es-ES',
  name,
  gender = 'mujer',
  volume = 1,
  onMeasure,
  speaker = browserSpeaker(),
}: VoiceOptions = {}): Voice => {
  const available = useVoices(speaker);
  const supported = useSupported(speaker);
  const selected = useMemo(
    () => pickVoice(available, { lang, name, gender }),
    [available, lang, name, gender],
  );
  const [known, setKnown] = useState<Store>(readStore);
  const [measuring, setMeasuring] = useState(false);
  const [latencyMs, setLatencyMs] = useState(0);
  const startedAt = useRef<number | undefined>(undefined);
  const requestedAt = useRef(0);

  const pace = selected === undefined ? undefined : known[selected.name];
  const active = enabled && supported && volume > 0 && selected !== undefined;

  /**
   * One silent pass per voice, on two words of different lengths — the only way to tell a
   * voice's pace from the fixed silence it wraps every utterance in. Measured once and
   * then fixed: a rate that kept moving would make the same clip sound different on every
   * press.
   */
  const measure = useCallback(
    (voice: VoiceInfo) => {
      setMeasuring(true);
      const samples: Sample[] = [];
      const next = (index: number) => {
        const word = CALIBRATION_WORDS[index];
        if (word === undefined) {
          const fitted = fitPace(samples, undefined);
          setMeasuring(false);
          if (fitted !== undefined) {
            setKnown((current) => ({ ...current, [voice.name]: fitted }));
            writePace(voice.name, fitted);
          }
          return;
        }
        const at = { started: undefined as number | undefined };
        requestedAt.current = performance.now();
        speaker.speak({
          text: word.text,
          lang: voice.lang,
          rate: NEUTRAL_RATE,
          volume: 0,
          voice,
          onStart: () => {
            at.started = performance.now();
            setLatencyMs(clampLatency(at.started - requestedAt.current));
          },
          onEnd: () => {
            if (at.started !== undefined)
              samples.push({
                syllables: word.syllables,
                measuredMs: performance.now() - at.started,
                rate: NEUTRAL_RATE,
              });
            next(index + 1);
          },
        });
      };
      next(0);
    },
    [speaker],
  );

  const speak = useCallback(
    ({ text, syllables, targetMs }: Utterance): boolean => {
      if (!active || selected === undefined) return false;
      if (pace === undefined) {
        if (!measuring) measure(selected);
        return false;
      }
      const rate = rateFor({ syllables, targetMs, pace });
      requestedAt.current = performance.now();
      speaker.speak({
        text,
        lang: selected.lang,
        rate,
        volume,
        voice: selected,
        onStart: () => {
          const now = performance.now();
          startedAt.current = now;
          setLatencyMs(clampLatency(now - requestedAt.current));
        },
        onEnd: () => {
          if (startedAt.current === undefined) return;
          const measuredMs = performance.now() - startedAt.current;
          startedAt.current = undefined;
          onMeasure?.({
            voice: selected.name,
            rate,
            targetMs,
            measuredMs,
            spokenMs: measuredMs - pace.overheadMs,
            driftMs: measuredMs - pace.overheadMs - targetMs,
            syllablesPerSecond: pace.syllablesPerSecond,
            overheadMs: pace.overheadMs,
            latencyMs,
          });
        },
      });
      return true;
    },
    [active, selected, pace, measuring, measure, volume, latencyMs, speaker, onMeasure],
  );

  const forget = useCallback(() => {
    setKnown({});
    forgetStored();
  }, []);

  const cancel = useCallback(() => {
    startedAt.current = undefined;
    speaker.cancel();
  }, [speaker]);

  return {
    supported,
    available,
    selected,
    active,
    pace,
    measuring,
    latencyMs,
    speak,
    cancel,
    forget,
  };
};
