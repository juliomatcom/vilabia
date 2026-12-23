import { toPhonemes, type Dialect } from '@/lib/domain/g2p';
import { spokenLength } from '@/lib/domain/timing';
import { toVisemes } from '@/lib/domain/viseme';
import {
  MAX_OVERHEAD_MS,
  MAX_OVERRUN_MS,
  MAX_PADDING_MS,
  MAX_PLAUSIBLE_SYLLABLES_PER_SECOND,
  MAX_RATE,
  MIN_FIT_SPREAD,
  MIN_PLAUSIBLE_SYLLABLES_PER_SECOND,
  MIN_RATE,
  NEUTRAL_RATE,
  SLOW_RATE,
} from './rates';

export {
  DRIFT_TOLERANCE_MS,
  ENGINE_SILENCE_MS,
  MAX_LATENCY_MS,
  MAX_OUTPUT_LATENCY_MS,
  MAX_RATE,
  MEASURE_TIMEOUT_MS,
  MIN_RATE,
  MOUTH_LEAD_MS,
  NEUTRAL_RATE,
  VOICE_WAIT_MS,
} from './rates';

export type VoiceInfo = {
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
};

export type Gender = 'mujer' | 'hombre';

const lengthOf = (text: string): number => spokenLength(toVisemes(toPhonemes(text)));

/**
 * Two lengths give a voice's pace; the same word again, slower, tells the silence it adds
 * to every utterance (which no rate changes) from the time it drawls the last syllable.
 */
export const CALIBRATION_WORDS: readonly {
  readonly text: string;
  readonly syllables: number;
  readonly rate: number;
}[] = [
  { text: 'Nos vemos el lunes por la tarde.', rate: NEUTRAL_RATE },
  { text: 'murciélago', rate: NEUTRAL_RATE },
  { text: 'murciélago', rate: SLOW_RATE },
].map((sample) => ({ ...sample, syllables: lengthOf(sample.text) }));

export type VoiceQuery = {
  readonly lang: string;
  readonly name?: string;
  readonly gender?: Gender;
};

export type RateInput = {
  /** Average syllables, from `spokenLength`; not a count. */
  readonly syllables: number;
  readonly targetMs: number;
  /** Omit for a voice that has not been heard yet: it speaks at its own natural rate. */
  readonly pace?: Pace;
};

export type Sample = {
  readonly syllables: number;
  readonly measuredMs: number;
  readonly rate: number;
};

/**
 * How a voice turns syllables into time: a pace, plus the silence it adds to every
 * utterance. Both are measured from the voice as it plays; neither is ever assumed.
 */
export type Pace = {
  readonly syllablesPerSecond: number;
  readonly overheadMs: number;
  /** Speech every utterance carries whatever its length. Unlike the silence, rate scales it. */
  readonly paddingMs?: number;
};

const SPANISH = 'es';

const FEMALE_NAMES: readonly string[] = [
  'monica',
  'paulina',
  'marisol',
  'angelica',
  'helena',
  'laura',
  'elvira',
  'dalia',
  'sabina',
  'esperanza',
  'lucia',
  'ximena',
  'sofia',
  'camila',
  'carmen',
  'conchita',
  'penelope',
  'triana',
  'irene',
  'nuria',
  'abril',
  'renata',
  'salome',
  'yolanda',
  'maria',
  'elena',
  'isabela',
  'lupe',
  'catalina',
  'francisca',
  'tania',
  'flo',
  'shelley',
  'sandy',
  'grandma',
];

const MALE_NAMES: readonly string[] = [
  'jorge',
  'juan',
  'diego',
  'carlos',
  'pablo',
  'alvaro',
  'enrique',
  'miguel',
  'rodrigo',
  'javier',
  'gonzalo',
  'pedro',
  'luis',
  'raul',
  'felipe',
  'liberto',
  'lorenzo',
  'tomas',
  'victor',
  'arnau',
  'elias',
  'damian',
  'cecilio',
  'dalmacio',
  'mateo',
  'andres',
  'eddy',
  'reed',
  'rocko',
  'grandpa',
];

/** Chrome's own voices carry no given name. Told apart by recording them: 125 Hz and 178 Hz. */
const UNNAMED_VOICES: Readonly<Record<string, Gender>> = {
  'Google español': 'hombre',
  'Google español de Estados Unidos': 'mujer',
};

/**
 * Chrome fires `end` up to a second after its own voices fall silent, so timing them by events
 * makes them hurry. Fitted instead to 14 recorded utterances each; the silence is what precedes
 * the sound and is already waited for.
 */
const RECORDED_PACES: Readonly<Record<string, Pace>> = {
  'Google español': { syllablesPerSecond: 8.75, overheadMs: 0, paddingMs: 232 },
  'Google español de Estados Unidos': { syllablesPerSecond: 5.85, overheadMs: 0, paddingMs: 243 },
};

export const recordedPace = (name: string): Pace | undefined => RECORDED_PACES[name];

// The system voices sound robotic next to these: Chrome's own, Edge's neural ones and the
// downloaded Apple ones.
const NATURAL_VOICE = /^google |natural|neural|premium|enhanced|mejorada/iu;

// Each weight outranks everything below it: the avatar is a woman, then a human-sounding voice,
// then the region.
const GENDER_WEIGHT = 16;
const NATURAL_WEIGHT = 8;

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value));

const normalize = (lang: string): string => lang.toLowerCase().replace('_', '-');

const base = (lang: string): string => normalize(lang).split('-')[0];

const tokens = (name: string): readonly string[] =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((token) => token.length > 0);

export const genderOf = ({ name }: VoiceInfo): Gender | undefined => {
  const unnamed = UNNAMED_VOICES[name];
  if (unnamed !== undefined) return unnamed;
  const parts = tokens(name);
  if (parts.some((part) => FEMALE_NAMES.includes(part))) return 'mujer';
  if (parts.some((part) => MALE_NAMES.includes(part))) return 'hombre';
  return undefined;
};

export const langFor = (dialect: Dialect): string => (dialect.seseo ? 'es-419' : 'es-ES');

export const spanishVoices = (voices: readonly VoiceInfo[]): readonly VoiceInfo[] =>
  voices.filter((voice) => base(voice.lang) === SPANISH);

const score = (voice: VoiceInfo, { lang, gender }: VoiceQuery): number =>
  (normalize(voice.lang) === normalize(lang) ? 4 : base(voice.lang) === base(lang) ? 2 : 0) +
  (gender !== undefined && genderOf(voice) === gender ? GENDER_WEIGHT : 0) +
  (NATURAL_VOICE.test(voice.name) ? NATURAL_WEIGHT : 0) +
  (voice.localService ? 1 : 0);

export const pickVoice = (voices: readonly VoiceInfo[], query: VoiceQuery): VoiceInfo | undefined =>
  voices.find((voice) => voice.name === query.name) ??
  spanishVoices(voices).reduce<VoiceInfo | undefined>(
    (best, voice) =>
      best === undefined || score(voice, query) > score(best, query) ? voice : best,
    undefined,
  );

/** The rate this span would need, before clamping. Undefined while the voice is unmeasured. */
export const requiredRate = ({ syllables, targetMs, pace }: RateInput): number | undefined =>
  pace === undefined || syllables <= 0 || targetMs <= 0 || pace.syllablesPerSecond <= 0
    ? undefined
    : ((pace.paddingMs ?? 0) + (syllables / pace.syllablesPerSecond) * 1000) / targetMs;

export const rateFor = (input: RateInput): number => {
  const required = requiredRate(input);
  return required === undefined ? NEUTRAL_RATE : clamp(required, MIN_RATE, MAX_RATE);
};

/**
 * Whether the voice can actually hold this span. Outside the clamp the engine cannot
 * stretch or hurry far enough, and speaking anyway would put the sound off the lips.
 */
export const canFit = (input: RateInput): boolean => {
  const required = requiredRate(input);
  if (required === undefined) return true;
  const overrunMs = (required / MAX_RATE - 1) * input.targetMs;
  return required >= MIN_RATE && overrunMs <= MAX_OVERRUN_MS;
};

const plausible = (pace: Pace): boolean =>
  pace.syllablesPerSecond >= MIN_PLAUSIBLE_SYLLABLES_PER_SECOND &&
  pace.syllablesPerSecond <= MAX_PLAUSIBLE_SYLLABLES_PER_SECOND &&
  pace.overheadMs >= 0 &&
  pace.overheadMs <= MAX_OVERHEAD_MS &&
  (pace.paddingMs ?? 0) <= MAX_PADDING_MS;

const fitLine = (samples: readonly Sample[]): Pace | undefined => {
  const points = samples
    .filter((sample) => sample.syllables > 0 && sample.measuredMs > 0 && sample.rate > 0)
    .map((sample) => ({ x: sample.syllables / sample.rate, y: sample.measuredMs }));
  if (points.length < 2) return undefined;
  const meanX = points.reduce((total, point) => total + point.x, 0) / points.length;
  const meanY = points.reduce((total, point) => total + point.y, 0) / points.length;
  const spread = points.reduce((total, point) => total + (point.x - meanX) ** 2, 0);
  const range =
    Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x));
  // Samples of one length at one rate sit on top of each other; a line through them is noise.
  if (spread === 0 || range < meanX * MIN_FIT_SPREAD) return undefined;
  const slope =
    points.reduce((total, point) => total + (point.x - meanX) * (point.y - meanY), 0) / spread;
  if (slope <= 0) return undefined;
  return { syllablesPerSecond: 1000 / slope, overheadMs: meanY - slope * meanX };
};

const splitPadding = (pace: Pace, samples: readonly Sample[]): Pace => {
  const slow = samples.find((sample) => sample.rate > 0 && sample.rate < NEUTRAL_RATE);
  const twin = samples.find(
    (sample) => sample.rate === NEUTRAL_RATE && sample.syllables === slow?.syllables,
  );
  if (slow === undefined || twin === undefined) return pace;
  const spokenMs = (slow.measuredMs - twin.measuredMs) / (1 / slow.rate - 1);
  const overheadMs = clamp(twin.measuredMs - spokenMs, 0, Math.max(0, pace.overheadMs));
  return { ...pace, overheadMs, paddingMs: pace.overheadMs - overheadMs };
};

export const fitPace = (
  samples: readonly Sample[],
  fallback: Pace | undefined,
): Pace | undefined => {
  const line = fitLine(samples.filter(({ rate }) => rate === NEUTRAL_RATE)) ?? fitLine(samples);
  const fitted = line === undefined ? undefined : splitPadding(line, samples);
  return fitted !== undefined && plausible(fitted) ? fitted : fallback;
};
