export const MIN_RATE = 0.5;
export const MAX_RATE = 2;
export const NEUTRAL_RATE = 1;

export const MIN_FIT_SPREAD = 0.2;

export const MIN_PLAUSIBLE_SYLLABLES_PER_SECOND = 1.5;
export const MAX_PLAUSIBLE_SYLLABLES_PER_SECOND = 14;
export const MAX_OVERHEAD_MS = 800;
export const MAX_PADDING_MS = 1000;
export const MAX_LATENCY_MS = 800;

export const DRIFT_TOLERANCE_MS = 120;

/** How long the voice may still sound after the mouth closes, at its fastest. */
export const MAX_OVERRUN_MS = 250;

/** The second rate a voice is measured at: far enough from 1 to tell silence from speech. */
export const SLOW_RATE = 0.6;

/** How long a measuring pass may wait on one utterance before it is written off. */
export const MEASURE_TIMEOUT_MS = 4000;

/** How far the mouth runs ahead of its own sound, as real articulation does. Not per voice. */
export const MOUTH_LEAD_MS = 30;

/** Silence between an engine's `start` event and its first sound: 80–110 ms, recorded. */
export const ENGINE_SILENCE_MS = 90;

export const MAX_OUTPUT_LATENCY_MS = 600;

/** Longest the mouth waits for the voice to start before it goes on without it. */
export const VOICE_WAIT_MS = 2500;
