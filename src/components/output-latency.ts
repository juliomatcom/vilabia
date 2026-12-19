import { MAX_OUTPUT_LATENCY_MS } from '@/lib/application/speech';

const audio = { context: undefined as AudioContext | undefined, ms: 0 };

/** Call from a gesture: a context the browser keeps suspended reports no latency. */
export const wakeOutputLatency = (): void => {
  if (typeof AudioContext === 'undefined') return;
  audio.context ??= new AudioContext();
  void audio.context.resume().catch(() => {});
};

/** A running context keeps the sound card open; nothing needs it while the app is muted. */
export const restOutputLatency = (): void => {
  void audio.context?.suspend().catch(() => {});
};

/** What the sound card, a headset or a virtual machine adds between the browser and the ear. */
export const outputLatencyMs = (): number => {
  const reported = Math.min(MAX_OUTPUT_LATENCY_MS, (audio.context?.outputLatency ?? 0) * 1000);
  // Averaged: under a virtual sound card one reading can be half or double the true delay.
  if (reported > 0) audio.ms = audio.ms === 0 ? reported : (audio.ms + reported) / 2;
  return audio.ms;
};
